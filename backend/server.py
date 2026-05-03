from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

from emergentintegrations.llm.chat import LlmChat, UserMessage


# -----------------------------------------------------------------------------
# Config
# -----------------------------------------------------------------------------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_DAYS = 30  # mobile = long-lived

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("kodemamas")

app = FastAPI(title="KodeMamas API")
api = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)


# -----------------------------------------------------------------------------
# Auth helpers
# -----------------------------------------------------------------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=ACCESS_TOKEN_DAYS),
        "iat": datetime.now(timezone.utc),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if creds is None or not creds.credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = creds.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


# -----------------------------------------------------------------------------
# Models
# -----------------------------------------------------------------------------
class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str
    language: Optional[str] = "en"


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TutorMessageIn(BaseModel):
    session_id: Optional[str] = None
    message: str


class CompleteLessonIn(BaseModel):
    lesson_id: str
    quiz_correct: Optional[bool] = True


# -----------------------------------------------------------------------------
# Gamification helpers
# -----------------------------------------------------------------------------
def level_from_xp(xp: int) -> Dict[str, Any]:
    # 100 xp per level, increasing
    level = 1
    remaining = xp
    threshold = 100
    while remaining >= threshold:
        remaining -= threshold
        level += 1
        threshold = int(threshold * 1.25)
    return {"level": level, "xp_in_level": remaining, "xp_for_next": threshold}


def update_streak(last_active: Optional[str], current_streak: int) -> int:
    today = datetime.now(timezone.utc).date()
    if not last_active:
        return 1
    last_date = datetime.fromisoformat(last_active).date()
    delta = (today - last_date).days
    if delta == 0:
        return max(current_streak, 1)
    if delta == 1:
        return current_streak + 1
    return 1


# -----------------------------------------------------------------------------
# Auth routes
# -----------------------------------------------------------------------------
@api.post("/auth/register")
async def register(body: RegisterIn):
    email = body.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": email,
        "name": body.name.strip(),
        "language": body.language or "en",
        "password_hash": hash_password(body.password),
        "xp": 0,
        "streak": 0,
        "last_active": None,
        "completed_lessons": [],
        "badges": [],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_access_token(user_id, email)
    user_doc.pop("password_hash", None)
    user_doc.pop("_id", None)
    return {"token": token, "user": user_doc}


@api.post("/auth/login")
async def login(body: LoginIn):
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"])
    user.pop("password_hash", None)
    user.pop("_id", None)
    return {"token": token, "user": user}


@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user


# -----------------------------------------------------------------------------
# Lessons
# -----------------------------------------------------------------------------
@api.get("/tracks")
async def list_tracks():
    tracks = await db.tracks.find({}, {"_id": 0}).sort("order", 1).to_list(100)
    return tracks


@api.get("/tracks/{track_id}/lessons")
async def list_lessons(track_id: str):
    lessons = await db.lessons.find({"track_id": track_id}, {"_id": 0}).sort("order", 1).to_list(200)
    return lessons


@api.get("/lessons/{lesson_id}")
async def get_lesson(lesson_id: str):
    lesson = await db.lessons.find_one({"id": lesson_id}, {"_id": 0})
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson


@api.post("/lessons/complete")
async def complete_lesson(body: CompleteLessonIn, user=Depends(get_current_user)):
    lesson = await db.lessons.find_one({"id": body.lesson_id}, {"_id": 0})
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    completed = set(user.get("completed_lessons", []))
    xp_gained = 0
    new_badges: List[str] = []
    if body.lesson_id not in completed:
        xp_gained = lesson.get("xp_reward", 20)
        completed.add(body.lesson_id)

    today_iso = datetime.now(timezone.utc).date().isoformat()
    new_streak = update_streak(user.get("last_active"), user.get("streak", 0))

    new_xp = user.get("xp", 0) + xp_gained

    # Award badges
    existing_badges = set(user.get("badges", []))
    if len(completed) >= 1 and "first_lesson" not in existing_badges:
        new_badges.append("first_lesson")
    if len(completed) >= 5 and "five_lessons" not in existing_badges:
        new_badges.append("five_lessons")
    if new_streak >= 3 and "streak_3" not in existing_badges:
        new_badges.append("streak_3")
    if new_streak >= 7 and "streak_7" not in existing_badges:
        new_badges.append("streak_7")
    final_badges = list(existing_badges.union(new_badges))

    await db.users.update_one(
        {"id": user["id"]},
        {
            "$set": {
                "completed_lessons": list(completed),
                "xp": new_xp,
                "streak": new_streak,
                "last_active": today_iso,
                "badges": final_badges,
            }
        },
    )
    return {
        "xp_gained": xp_gained,
        "total_xp": new_xp,
        "streak": new_streak,
        "level": level_from_xp(new_xp),
        "new_badges": new_badges,
        "completed_lessons": list(completed),
    }


@api.get("/progress")
async def get_progress(user=Depends(get_current_user)):
    xp = user.get("xp", 0)
    return {
        "xp": xp,
        "streak": user.get("streak", 0),
        "completed_lessons": user.get("completed_lessons", []),
        "badges": user.get("badges", []),
        "level": level_from_xp(xp),
    }


# -----------------------------------------------------------------------------
# AI Tutor (Sis Kode)
# -----------------------------------------------------------------------------
TUTOR_SYSTEM_PROMPT = (
    "You are Sis Kode, a warm, encouraging AI tutor for KodeMamas — a coding education app "
    "for township mothers and girls in South Africa learning HTML, CSS, and Python. "
    "You are kind, patient, and culturally aware. Speak like a supportive big sister. "
    "Keep replies short (3-6 sentences). Use simple words, real-life analogies, and tiny code "
    "examples in fenced code blocks when helpful. Celebrate effort. If asked something off-topic, "
    "gently bring it back to coding. Never lecture; always encourage."
)


@api.post("/tutor/chat")
async def tutor_chat(body: TutorMessageIn, user=Depends(get_current_user)):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="LLM key not configured")
    session_id = body.session_id or str(uuid.uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()

    # Ensure session exists (per user)
    session = await db.tutor_sessions.find_one({"id": session_id, "user_id": user["id"]})
    if not session:
        await db.tutor_sessions.insert_one(
            {
                "id": session_id,
                "user_id": user["id"],
                "title": body.message[:60],
                "created_at": now_iso,
                "updated_at": now_iso,
            }
        )

    # Save user message
    await db.tutor_messages.insert_one(
        {
            "id": str(uuid.uuid4()),
            "session_id": session_id,
            "user_id": user["id"],
            "role": "user",
            "text": body.message,
            "created_at": now_iso,
        }
    )

    # Build chat with history (rebuild via library — uses session_id internally)
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"{user['id']}:{session_id}",
        system_message=TUTOR_SYSTEM_PROMPT,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    try:
        reply = await chat.send_message(UserMessage(text=body.message))
    except Exception as e:
        logger.exception("LLM call failed")
        raise HTTPException(status_code=500, detail=f"Tutor unavailable: {str(e)[:100]}")

    reply_text = reply if isinstance(reply, str) else str(reply)

    await db.tutor_messages.insert_one(
        {
            "id": str(uuid.uuid4()),
            "session_id": session_id,
            "user_id": user["id"],
            "role": "assistant",
            "text": reply_text,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    await db.tutor_sessions.update_one(
        {"id": session_id}, {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
    )

    return {"session_id": session_id, "reply": reply_text}


@api.get("/tutor/sessions")
async def tutor_sessions(user=Depends(get_current_user)):
    sessions = (
        await db.tutor_sessions.find({"user_id": user["id"]}, {"_id": 0})
        .sort("updated_at", -1)
        .to_list(100)
    )
    return sessions


@api.get("/tutor/sessions/{session_id}/messages")
async def tutor_session_messages(session_id: str, user=Depends(get_current_user)):
    msgs = (
        await db.tutor_messages.find(
            {"session_id": session_id, "user_id": user["id"]}, {"_id": 0}
        )
        .sort("created_at", 1)
        .to_list(500)
    )
    return msgs


# -----------------------------------------------------------------------------
# i18n strings
# -----------------------------------------------------------------------------
I18N = {
    "en": {
        "app_name": "KodeMamas",
        "tagline": "Code your future, sister.",
        "welcome": "Welcome",
        "start_learning": "Start Learning",
        "login": "Login",
        "signup": "Sign Up",
        "email": "Email",
        "password": "Password",
        "name": "Your Name",
        "home": "Home",
        "lessons": "Lessons",
        "tutor": "Tutor",
        "profile": "Profile",
        "streak": "Day Streak",
        "xp": "XP",
        "level": "Level",
        "continue_learning": "Continue Learning",
        "your_tracks": "Your Tracks",
        "ask_sis_kode": "Ask Sis Kode",
        "tutor_intro": "Hi sisi! I'm Sis Kode. Ask me anything about coding ✨",
        "send": "Send",
        "complete_lesson": "Complete Lesson",
        "lesson_complete": "Yebo! Lesson complete",
        "next_step": "Next Step",
        "logout": "Logout",
        "badges": "Badges",
        "completed": "Completed",
        "type_message": "Type your question...",
        "have_account": "Already have an account?",
        "no_account": "New here?",
        "choose_language": "Choose your language",
    },
    "zu": {
        "app_name": "KodeMamas",
        "tagline": "Kheta ikusasa lakho ngokukhoda.",
        "welcome": "Sawubona",
        "start_learning": "Qala Ukufunda",
        "login": "Ngena",
        "signup": "Bhalisa",
        "email": "I-imeyili",
        "password": "Iphasiwedi",
        "name": "Igama Lakho",
        "home": "Ekhaya",
        "lessons": "Izifundo",
        "tutor": "Uthisha",
        "profile": "Iphrofayela",
        "streak": "Izinsuku ezilandelanayo",
        "xp": "I-XP",
        "level": "Izinga",
        "continue_learning": "Qhubeka Ufunde",
        "your_tracks": "Izindlela Zakho",
        "ask_sis_kode": "Buza u-Sis Kode",
        "tutor_intro": "Sawubona sisi! NginguSis Kode. Buza noma yini ngokukhoda ✨",
        "send": "Thumela",
        "complete_lesson": "Qedela Isifundo",
        "lesson_complete": "Yebo! Isifundo siphelile",
        "next_step": "Isinyathelo Esilandelayo",
        "logout": "Phuma",
        "badges": "Izimpawu",
        "completed": "Sekuqediwe",
        "type_message": "Bhala umbuzo wakho...",
        "have_account": "Sewunalo i-akhawunti?",
        "no_account": "Umusha lapha?",
        "choose_language": "Khetha ulimi lwakho",
    },
    "xh": {
        "app_name": "KodeMamas",
        "tagline": "Yakha ikamva lakho ngekhowudi.",
        "welcome": "Molo",
        "start_learning": "Qalisa Ukufunda",
        "login": "Ngena",
        "signup": "Bhalisa",
        "email": "I-imeyile",
        "password": "Igama lokugqitha",
        "name": "Igama Lakho",
        "home": "Ekhaya",
        "lessons": "Izifundo",
        "tutor": "Utitshala",
        "profile": "Iprofayile",
        "streak": "Iintsuku Ezilandelelanayo",
        "xp": "I-XP",
        "level": "Inqanaba",
        "continue_learning": "Qhubeka Ufunde",
        "your_tracks": "Iindlela Zakho",
        "ask_sis_kode": "Buza uSis Kode",
        "tutor_intro": "Molo sisi! NdinguSis Kode. Ndibuze nantoni na ngekhowudi ✨",
        "send": "Thumela",
        "complete_lesson": "Gqibezela Isifundo",
        "lesson_complete": "Ewe! Isifundo sigqityiwe",
        "next_step": "Inyathelo Elilandelayo",
        "logout": "Phuma",
        "badges": "Iibheji",
        "completed": "Sigqityiwe",
        "type_message": "Bhala umbuzo wakho...",
        "have_account": "Sele unayo i-akhawunti?",
        "no_account": "Umtsha apha?",
        "choose_language": "Khetha ulwimi lwakho",
    },
}


@api.get("/i18n/{lang}")
async def get_i18n(lang: str):
    return I18N.get(lang, I18N["en"])


@api.get("/")
async def root():
    return {"app": "KodeMamas API", "status": "ok"}


# -----------------------------------------------------------------------------
# Seed data
# -----------------------------------------------------------------------------
SEED_TRACKS = [
    {
        "id": "track-html",
        "title": "HTML Basics",
        "subtitle": "Build your first web page",
        "color": "#E05A47",
        "icon": "code",
        "order": 1,
    },
    {
        "id": "track-css",
        "title": "CSS Styling",
        "subtitle": "Make it beautiful",
        "color": "#F3B562",
        "icon": "palette",
        "order": 2,
    },
    {
        "id": "track-python",
        "title": "Python Intro",
        "subtitle": "Talk to the computer",
        "color": "#0E7C7B",
        "icon": "terminal",
        "order": 3,
    },
]

SEED_LESSONS = [
    # HTML
    {
        "id": "html-1",
        "track_id": "track-html",
        "order": 1,
        "title": "What is HTML?",
        "summary": "Learn what HTML is and why we use it.",
        "duration_min": 5,
        "xp_reward": 20,
        "steps": [
            {"type": "text", "content": "HTML is the language used to build web pages. Think of it like the bricks of a house — every website you visit is built using HTML."},
            {"type": "text", "content": "Each piece of content on a page (a heading, a paragraph, a button) is wrapped in a tag like <h1> or <p>."},
            {"type": "code", "language": "html", "content": "<h1>Sawubona, World!</h1>\n<p>This is my first web page.</p>"},
            {"type": "quiz", "question": "What does HTML stand for?", "options": ["Hyper Text Markup Language", "How To Make Lemonade", "Home Tool Mark Language"], "answer": 0},
        ],
    },
    {
        "id": "html-2",
        "track_id": "track-html",
        "order": 2,
        "title": "Headings & Paragraphs",
        "summary": "Make your text look organized.",
        "duration_min": 6,
        "xp_reward": 25,
        "steps": [
            {"type": "text", "content": "Headings tell your reader what is important. We have <h1> (biggest) all the way to <h6> (smallest)."},
            {"type": "code", "language": "html", "content": "<h1>My Story</h1>\n<h2>Chapter 1</h2>\n<p>Once upon a time in eMzansi...</p>"},
            {"type": "quiz", "question": "Which is the biggest heading?", "options": ["<h1>", "<h6>", "<p>"], "answer": 0},
        ],
    },
    {
        "id": "html-3",
        "track_id": "track-html",
        "order": 3,
        "title": "Links and Images",
        "summary": "Connect pages and add pictures.",
        "duration_min": 6,
        "xp_reward": 25,
        "steps": [
            {"type": "text", "content": "Links take us to other pages. Images bring our page to life."},
            {"type": "code", "language": "html", "content": "<a href=\"https://google.com\">Visit Google</a>\n<img src=\"flower.jpg\" alt=\"A flower\" />"},
            {"type": "quiz", "question": "Which tag creates a link?", "options": ["<img>", "<a>", "<link>"], "answer": 1},
        ],
    },
    # CSS
    {
        "id": "css-1",
        "track_id": "track-css",
        "order": 1,
        "title": "What is CSS?",
        "summary": "Add colors and style to your pages.",
        "duration_min": 5,
        "xp_reward": 20,
        "steps": [
            {"type": "text", "content": "CSS makes your HTML look beautiful — colors, fonts, spacing. Like choosing the doek and dress for your page."},
            {"type": "code", "language": "css", "content": "h1 {\n  color: #E05A47;\n  font-size: 32px;\n}"},
            {"type": "quiz", "question": "What does CSS do?", "options": ["Stores data", "Styles web pages", "Sends emails"], "answer": 1},
        ],
    },
    {
        "id": "css-2",
        "track_id": "track-css",
        "order": 2,
        "title": "Colors & Backgrounds",
        "summary": "Paint your page with bold colors.",
        "duration_min": 6,
        "xp_reward": 25,
        "steps": [
            {"type": "text", "content": "You can use color names ('red'), hex codes (#E05A47) or rgb() values."},
            {"type": "code", "language": "css", "content": "body {\n  background-color: #FFF9F5;\n}\np {\n  color: #2D2422;\n}"},
            {"type": "quiz", "question": "Which is a hex color?", "options": ["red", "#FF0000", "color(red)"], "answer": 1},
        ],
    },
    {
        "id": "css-3",
        "track_id": "track-css",
        "order": 3,
        "title": "Spacing & Boxes",
        "summary": "Master margins and padding.",
        "duration_min": 7,
        "xp_reward": 30,
        "steps": [
            {"type": "text", "content": "Every element is a box. Padding is space inside the box. Margin is space outside."},
            {"type": "code", "language": "css", "content": ".card {\n  padding: 16px;\n  margin: 8px;\n  border-radius: 12px;\n}"},
            {"type": "quiz", "question": "What is space INSIDE the element?", "options": ["margin", "padding", "border"], "answer": 1},
        ],
    },
    # Python
    {
        "id": "py-1",
        "track_id": "track-python",
        "order": 1,
        "title": "Hello, Python",
        "summary": "Write your first Python program.",
        "duration_min": 5,
        "xp_reward": 20,
        "steps": [
            {"type": "text", "content": "Python is a friendly programming language used everywhere — from Instagram to NASA. Let's say hello!"},
            {"type": "code", "language": "python", "content": "print(\"Sawubona, world!\")"},
            {"type": "quiz", "question": "What does print() do?", "options": ["Sends an SMS", "Shows text on screen", "Prints to a printer"], "answer": 1},
        ],
    },
    {
        "id": "py-2",
        "track_id": "track-python",
        "order": 2,
        "title": "Variables",
        "summary": "Save things to use later.",
        "duration_min": 6,
        "xp_reward": 25,
        "steps": [
            {"type": "text", "content": "A variable is a name for a value, like a labeled jar in your kitchen."},
            {"type": "code", "language": "python", "content": "name = \"Thandi\"\nage = 25\nprint(\"Hi\", name)"},
            {"type": "quiz", "question": "Which line creates a variable?", "options": ["print(name)", "name = \"Thandi\"", "Hi, Thandi"], "answer": 1},
        ],
    },
    {
        "id": "py-3",
        "track_id": "track-python",
        "order": 3,
        "title": "If Statements",
        "summary": "Make decisions in your code.",
        "duration_min": 7,
        "xp_reward": 30,
        "steps": [
            {"type": "text", "content": "Use 'if' to do something only when a condition is true."},
            {"type": "code", "language": "python", "content": "age = 18\nif age >= 18:\n    print(\"You can vote!\")\nelse:\n    print(\"Not yet, sisi.\")"},
            {"type": "quiz", "question": "What runs when age is 16?", "options": ["You can vote!", "Not yet, sisi.", "Nothing"], "answer": 1},
        ],
    },
]


async def seed_database():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.lessons.create_index("id", unique=True)
    await db.tracks.create_index("id", unique=True)
    await db.tutor_sessions.create_index([("user_id", 1), ("updated_at", -1)])
    await db.tutor_messages.create_index([("session_id", 1), ("created_at", 1)])

    # Seed tracks
    for t in SEED_TRACKS:
        await db.tracks.update_one({"id": t["id"]}, {"$set": t}, upsert=True)
    # Seed lessons
    for l in SEED_LESSONS:
        await db.lessons.update_one({"id": l["id"]}, {"$set": l}, upsert=True)
    logger.info("Seeded %d tracks and %d lessons", len(SEED_TRACKS), len(SEED_LESSONS))


@app.on_event("startup")
async def on_startup():
    await seed_database()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


# Mount router & CORS
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
