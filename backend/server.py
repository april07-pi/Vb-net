from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Dict, List, Optional
import asyncio
import logging
import os
import uuid

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.cors import CORSMiddleware

try:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
except ImportError:  # pragma: no cover
    LlmChat = None
    UserMessage = None

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
db_name = os.environ["DB_NAME"]
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

JWT_SECRET = os.environ["JWT_SECRET_KEY"]
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
MAMAAI_PROVIDER = "openai"
MAMAAI_MODEL = "gpt-5.2"
MAMAAI_TIMEOUT_SECONDS = 7
MAMAAI_FAILURE_THRESHOLD = 2
MAMAAI_COOLDOWN_SECONDS = 90
llm_failure_count = 0
llm_cooldown_until: Optional[datetime] = None

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

app = FastAPI(title="KodeMamas API")
api_router = APIRouter(prefix="/api")

LANGUAGE_OPTIONS = [
    {"code": "en", "label": "English"},
    {"code": "zu", "label": "isiZulu"},
    {"code": "xh", "label": "isiXhosa"},
    {"code": "st", "label": "Sesotho"},
    {"code": "tn", "label": "Setswana"},
    {"code": "af", "label": "Afrikaans"},
    {"code": "nso", "label": "Sepedi"},
    {"code": "ss", "label": "siSwati"},
    {"code": "ts", "label": "Xitsonga"},
    {"code": "ve", "label": "Tshivenda"},
    {"code": "nr", "label": "isiNdebele"},
]

DAILY_MISSIONS = [
    {
        "id": "daily-html",
        "titles": {
            "en": "Read one HTML lesson",
            "zu": "Funda isifundo esisodwa se-HTML",
            "xh": "Funda isifundo esinye se-HTML",
            "st": "Bala thuto e le nngwe ya HTML",
            "tn": "Bala thuto e le nngwe ya HTML",
            "af": "Lees een HTML-les",
            "nso": "Bala thuto e tee ya HTML",
            "ss": "Funda sifundvo sinye se-HTML",
            "ts": "Hlaya dyondzo yin'we ya HTML",
            "ve": "Vhalani ngudo nthihi ya HTML",
            "nr": "Funda isifundo sinye se-HTML",
        },
        "xp": 10,
    },
    {
        "id": "daily-practice",
        "titles": {
            "en": "Practice 10 minutes in playground",
            "zu": "Prakthiza imizuzu eyi-10 ku-playground",
            "xh": "Qhelisela imizuzu eyi-10 kwi-playground",
            "st": "Iketse metsotso e 10 playground",
            "tn": "Itlwaetse metsotso e 10 mo playground",
            "af": "Oefen 10 minute in die playground",
            "nso": "Ithute metsotso ye 10 mo playground",
            "ss": "Prakthiza imizuzu le-10 ku-playground",
            "ts": "Prakthiza timinete ta 10 eka playground",
            "ve": "Ita practice ya minethe ya 10 playground",
            "nr": "Prakthiza imizuzu eli-10 ku-playground",
        },
        "xp": 10,
    },
    {
        "id": "daily-question",
        "titles": {
            "en": "Ask MamaAI one coding question",
            "zu": "Buza iMamaAI umbuzo owodwa wekhodi",
            "xh": "Buza iMamaAI umbuzo omnye wekhowudi",
            "st": "Botsa MamaAI potso e le nngwe ya coding",
            "tn": "Botsa MamaAI potso e le nngwe ya coding",
            "af": "Vra MamaAI een koderingsvraag",
            "nso": "Botšiša MamaAI potšišo e tee ya coding",
            "ss": "Buza MamaAI umbuto munye wekhodi",
            "ts": "Vutisa MamaAI xivutiso xin'we xa coding",
            "ve": "Vhudzisa MamaAI mbudziso nthihi ya coding",
            "nr": "Buza iMamaAI umbuzo munye wekhowudi",
        },
        "xp": 10,
    },
]

WELCOME_MESSAGES = {
    "en": "Welcome back, {name}!",
    "zu": "Siyakwamukela futhi, {name}!",
    "xh": "Wamkelekile kwakhona, {name}!",
    "st": "Rea o amohela hape, {name}!",
    "tn": "Re go amogela gape, {name}!",
    "af": "Welkom terug, {name}!",
    "nso": "Rea go amogela gape, {name}!",
    "ss": "Wemukelekile futsi, {name}!",
    "ts": "Wa amukeriwa nakambe, {name}!",
    "ve": "Ro u amukela hafhu, {name}!",
    "nr": "Siyakwamukela godu, {name}!",
}

PROGRAMMING_LANGUAGES = [
    {"id": "html", "label": "HTML"},
    {"id": "css", "label": "CSS"},
    {"id": "javascript", "label": "JavaScript"},
    {"id": "visual-basic", "label": "Visual Basic"},
]

COURSES_TEMPLATE = [
    {
        "id": "digital-basics",
        "title": "Digital Basics",
        "description": "Build confidence with computers and internet basics.",
        "order": 1,
        "lessons": [
            {
                "id": "what-is-computer",
                "title": "What is a Computer",
                "explanation": "A computer is a machine that follows instructions. It can help with school, business, jobs, and communication.",
                "code_example": "Input: Name\nProcess: Save the name\nOutput: Hello, Mama!",
                "exercise_prompt": "Write one sentence: How can a computer help your family?",
                "solution_keywords": ["help", "family", "work", "learn"],
                "language": "concept",
            },
            {
                "id": "internet-basics",
                "title": "How the Internet Works",
                "explanation": "The internet connects many computers and phones around the world so they can share information quickly.",
                "code_example": "Phone -> Network -> Web Server -> Response",
                "exercise_prompt": "Write two steps of what happens when you open a website.",
                "solution_keywords": ["network", "server", "request", "response"],
                "language": "concept",
            },
        ],
    },
    {
        "id": "web-development",
        "title": "Web Development",
        "description": "Create real web pages with HTML, CSS, and JavaScript.",
        "order": 2,
        "lessons": [
            {
                "id": "html-intro",
                "title": "HTML Basics",
                "explanation": "HTML gives structure to a web page using tags like <h1>, <p>, and <button>.",
                "code_example": "<h1>Welcome to KodeMamas</h1>\n<p>I am learning to code.</p>",
                "exercise_prompt": "Create a heading and one paragraph about your coding dream.",
                "solution_keywords": ["<h1>", "<p>"],
                "language": "html",
            },
            {
                "id": "css-intro",
                "title": "CSS Basics",
                "explanation": "CSS styles your page with colors, spacing, and layout.",
                "code_example": "h1 { color: teal; }\np { font-size: 18px; }",
                "exercise_prompt": "Style your heading with a new color and font size.",
                "solution_keywords": ["color", "font-size"],
                "language": "css",
            },
            {
                "id": "js-intro",
                "title": "JavaScript Basics",
                "explanation": "JavaScript makes pages interactive. It can respond to clicks and show messages.",
                "code_example": "const name = 'Mama';\nalert('Welcome ' + name);",
                "exercise_prompt": "Create a variable for your name and print a welcome message.",
                "solution_keywords": ["const", "let", "alert", "console.log"],
                "language": "javascript",
            },
        ],
    },
    {
        "id": "programming",
        "title": "Programming",
        "description": "Start coding logic with Visual Basic concepts.",
        "order": 3,
        "lessons": [
            {
                "id": "vb-intro",
                "title": "Visual Basic Programming",
                "explanation": "Visual Basic is a beginner-friendly language used to build simple desktop apps.",
                "code_example": "Dim greeting As String\ngreeting = \"Hello Mama\"\nMsgBox(greeting)",
                "exercise_prompt": "Write a VB variable called city and show it with MsgBox.",
                "solution_keywords": ["Dim", "MsgBox"],
                "language": "visual-basic",
            },
            {
                "id": "vb-variables",
                "title": "Variables",
                "explanation": "Variables store values like names, ages, and scores.",
                "code_example": "Dim age As Integer\nage = 29",
                "exercise_prompt": "Create a variable for your age.",
                "solution_keywords": ["Dim", "As Integer", "="],
                "language": "visual-basic",
            },
            {
                "id": "vb-conditions",
                "title": "Conditions",
                "explanation": "Conditions help your program decide what to do using If...Then...Else.",
                "code_example": "If score >= 50 Then\n  MsgBox(\"Pass\")\nElse\n  MsgBox(\"Try Again\")\nEnd If",
                "exercise_prompt": "Write an If statement that checks if age is above 18.",
                "solution_keywords": ["If", "Then", "Else", "End If"],
                "language": "visual-basic",
            },
            {
                "id": "vb-message-box",
                "title": "Message Boxes",
                "explanation": "MsgBox shows a popup message to users.",
                "code_example": "MsgBox(\"Welcome to your first app!\")",
                "exercise_prompt": "Show a welcome message box for your project.",
                "solution_keywords": ["MsgBox"],
                "language": "visual-basic",
            },
            {
                "id": "vb-simple-app",
                "title": "Simple Desktop Apps",
                "explanation": "You can combine variables and buttons to create simple useful desktop apps.",
                "code_example": "Dim total As Integer\ntotal = 20 + 30\nMsgBox(total)",
                "exercise_prompt": "Create a small VB example that adds two numbers and shows the result.",
                "solution_keywords": ["Dim", "+", "MsgBox"],
                "language": "visual-basic",
            },
        ],
    },
]


class LanguageOption(BaseModel):
    code: str
    label: str


class ProgrammingLanguageOption(BaseModel):
    id: str
    label: str


class UserSignupRequest(BaseModel):
    name: str
    phone: str
    password: str
    language: str


class UserLoginRequest(BaseModel):
    phone: str
    password: str


class UserPublic(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    name: str
    phone: str
    language: str
    xp: int
    level: str
    streak: int
    badges: List[str]
    completed_lessons: List[str]
    completed_courses: List[str]


class AuthResponse(BaseModel):
    token: str
    user: UserPublic
    message: str


class MissionItem(BaseModel):
    id: str
    title: str
    xp: int
    completed: bool


class DashboardResponse(BaseModel):
    welcome_message: str
    xp: int
    level: str
    streak: int
    progress_percent: float
    badges: List[str]
    completed_lessons_count: int
    total_lessons_count: int
    missions: List[MissionItem]


class Lesson(BaseModel):
    id: str
    title: str
    explanation: str
    code_example: str
    exercise_prompt: str
    solution_keywords: List[str]
    language: str


class Course(BaseModel):
    id: str
    title: str
    description: str
    order: int
    lessons: List[Lesson]


class LessonCompletionRequest(BaseModel):
    course_id: str
    lesson_id: str
    answer: Optional[str] = ""


class CompletionResponse(BaseModel):
    xp: int
    level: str
    streak: int
    badges: List[str]
    completed_lessons: List[str]
    message: str


class LeaderboardEntry(BaseModel):
    rank: int
    name: str
    xp: int
    level: str


class CommunityPostCreate(BaseModel):
    title: str
    content: str
    category: str = "general"


class CommunityPost(BaseModel):
    id: str
    user_id: str
    user_name: str
    category: str
    title: str
    content: str
    created_at: str


class TutorChatRequest(BaseModel):
    message: str
    language: Optional[str] = "en"


class TutorChatResponse(BaseModel):
    answer: str
    mode: str = "fallback"


class TutorHistoryItem(BaseModel):
    id: str
    role: str
    text: str
    created_at: str


class LanguageUpdateRequest(BaseModel):
    language: str


class CertificateResponse(BaseModel):
    title: str
    learner_name: str
    level: str
    xp: int
    completed_lessons: int
    completed_courses: int
    issued_at: str
    message: str


class OfflinePackResponse(BaseModel):
    course_id: str
    downloaded_at: str
    lessons: List[Lesson]


class OfflineSyncRequest(BaseModel):
    completions: List[LessonCompletionRequest]


class OfflineSyncResponse(BaseModel):
    synced_count: int
    xp: int
    level: str
    streak: int
    message: str


class ProfileResponse(BaseModel):
    user: UserPublic


def utc_iso_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def compute_level(xp: int) -> str:
    if xp >= 500:
        return "Programmer"
    if xp >= 250:
        return "Developer"
    if xp >= 100:
        return "Web Explorer"
    return "Beginner"


def create_access_token(subject: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": subject, "exp": expire}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_user_or_401(token: str = Depends(oauth2_scheme)) -> Dict:
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
    )
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise credentials_error
    except JWTError as exc:
        raise credentials_error from exc

    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise credentials_error
    return user


def to_public_user(user_doc: Dict) -> UserPublic:
    return UserPublic(
        id=user_doc["id"],
        name=user_doc["name"],
        phone=user_doc["phone"],
        language=user_doc.get("language", "en"),
        xp=int(user_doc.get("xp", 0)),
        level=user_doc.get("level", "Beginner"),
        streak=int(user_doc.get("streak", 0)),
        badges=user_doc.get("badges", []),
        completed_lessons=user_doc.get("completed_lessons", []),
        completed_courses=user_doc.get("completed_courses", []),
    )


def calculate_progress(user_doc: Dict, total_lessons: int) -> float:
    if total_lessons <= 0:
        return 0
    completed = len(user_doc.get("completed_lessons", []))
    return round((completed / total_lessons) * 100, 1)


def build_tutor_reply(message: str, language: str) -> str:
    text = message.lower()
    intro = {
        "en": "Hello Mama! ",
        "zu": "Sawubona Mama! ",
        "st": "Lumela Mama! ",
        "tn": "Dumela Mama! ",
        "xh": "Molo Mama! ",
        "af": "Hallo Mama! ",
        "nso": "Thobela Mama! ",
        "ss": "Sawubona Mama! ",
        "ts": "Avuxeni Mama! ",
        "ve": "Ndaa Mama! ",
        "nr": "Lotjhani Mama! ",
    }.get(language, "Hello Mama! ")

    responses = {
        "what_is_coding": {
            "en": "Coding is giving clear step-by-step instructions to a computer so it can solve a problem.",
            "zu": "Ukubhala ikhodi ukunikeza ikhompuyutha imiyalo ecacile ngesinyathelo ngesinyathelo ukuze ixazulule inkinga.",
            "xh": "Ukubhala ikhowudi kukunika ikhompyutha imiyalelo ecacileyo inyathelo nenyathelo ukuze isombulule ingxaki.",
            "st": "Coding ke ho fa khomphutha ditaelo tse hlakileng ka mehato hore e rarolle bothata.",
            "tn": "Coding ke go naya khomputara ditaelo ka dikgato gore e rarabolole bothata.",
            "af": "Kodering is om stap-vir-stap instruksies aan 'n rekenaar te gee om 'n probleem op te los.",
        },
        "html": {
            "en": "HTML is the structure of a webpage, like the bricks of a house. It creates headings, paragraphs, buttons, and links.",
            "zu": "I-HTML iyisakhiwo sekhasi lewebhu, njengamatshe endlu. Yakha izihloko, izigaba, izinkinobho nezixhumanisi.",
            "xh": "I-HTML sisakhiwo sephepha lewebhu, njengamatye endlu. Yenza izihloko, imihlathi, amaqhosha neelinki.",
            "st": "HTML ke sebopeho sa leqephe la web. E etsa dihlooho, diparagraph, dikonopo le di-link.",
            "tn": "HTML ke popego ya letlakala la web. E dira ditlhogo, dipharagraphe, dikonopo le dikgokaganyo.",
            "af": "HTML is die struktuur van 'n webblad en maak opskrifte, paragrawe, knoppies en skakels.",
        },
        "fix": {
            "en": "Start by checking spelling, opening and closing tags, and variable names. Share your code line-by-line and I will guide you.",
            "zu": "Qala ngokuhlola isipelingi, amathegi okuvula nokuvala, namagama eziguquguqukayo. Yabelana ngekhodi yakho umugqa ngomugqa.",
            "xh": "Qala ngokujonga upelo, iitag ezivulayo nezivalayo, namagama ee-variable. Yabelana ngekhowudi yakho umgca ngomgca.",
            "st": "Qala ka ho hlahloba mopeleto, ditag tsa ho bula/kwala, le mabitso a variables. Romela khoutu mola ka mola.",
            "tn": "Simolola ka go tlhola mopeleto, ditag tsa go bula/le go tswala le maina a variable. Romela khoutu mola ka mola.",
            "af": "Begin deur spelling, oop- en toemaak-tags en veranderlike name te kontroleer. Deel jou kode lyn vir lyn.",
        },
        "default": {
            "en": "You are doing well. Ask me about HTML, JavaScript, Visual Basic, or how to solve beginner coding exercises.",
            "zu": "Wenza kahle. Buza nge-HTML, JavaScript, Visual Basic, noma indlela yokuxazulula izivivinyo zokuqala.",
            "xh": "Uqhuba kakuhle. Buza nge-HTML, JavaScript, Visual Basic, okanye indlela yokusombulula imisebenzi yabaqalayo.",
            "st": "O etsa hantle. Mpotse ka HTML, JavaScript, Visual Basic, kapa ditharollo tsa boikoetliso ba baqalang.",
            "tn": "O dira sentle. Mpotse ka HTML, JavaScript, Visual Basic kgotsa ditharabololo tsa ba simololang.",
            "af": "Jy doen goed. Vra my oor HTML, JavaScript, Visual Basic of beginner kodering oefeninge.",
        },
    }

    if "what is coding" in text or "what is programming" in text:
        return intro + responses["what_is_coding"].get(language, responses["what_is_coding"]["en"])
    if "html" in text:
        return intro + responses["html"].get(language, responses["html"]["en"])
    if "fix" in text or "error" in text or "help" in text:
        return intro + responses["fix"].get(language, responses["fix"]["en"])
    return intro + responses["default"].get(language, responses["default"]["en"])


def supported_language_codes() -> set[str]:
    return {item["code"] for item in LANGUAGE_OPTIONS}


async def llm_tutor_response(user_doc: Dict, message: str, language: str) -> Optional[str]:
    global llm_failure_count, llm_cooldown_until

    if not (EMERGENT_LLM_KEY and LlmChat and UserMessage):
        return None

    now = datetime.now(timezone.utc)
    if llm_cooldown_until and now < llm_cooldown_until:
        return None

    history = (
        await db.tutor_messages.find({"user_id": user_doc["id"]}, {"_id": 0})
        .sort("created_at", -1)
        .limit(6)
        .to_list(6)
    )
    ordered_history = list(reversed(history))
    history_text = "\n".join([f"{item.get('role', 'user')}: {item.get('text', '')}" for item in ordered_history])

    lang_name = next((item["label"] for item in LANGUAGE_OPTIONS if item["code"] == language), "English")
    system_message = (
        "You are MamaAI, a warm coding tutor for beginners in African townships. "
        "Use simple words, short steps, and practical examples. "
        "Always respond in the selected language when possible."
    )
    prompt_text = (
        f"Selected language: {lang_name} ({language}).\n"
        f"Learner name: {user_doc.get('name', 'Mama Learner')}\n"
        f"Recent chat:\n{history_text if history_text else 'No previous messages.'}\n\n"
        f"User question: {message}\n"
        "Give a beginner-friendly answer in 4-7 short sentences."
    )

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"mamai-{user_doc['id']}",
            system_message=system_message,
        ).with_model(MAMAAI_PROVIDER, MAMAAI_MODEL)
        response_text = await asyncio.wait_for(
            chat.send_message(UserMessage(text=prompt_text)),
            timeout=MAMAAI_TIMEOUT_SECONDS,
        )
        if not response_text:
            llm_failure_count += 1
            return None
        llm_failure_count = 0
        llm_cooldown_until = None
        return str(response_text).strip()
    except Exception:
        llm_failure_count += 1
        if llm_failure_count >= MAMAAI_FAILURE_THRESHOLD:
            llm_cooldown_until = datetime.now(timezone.utc) + timedelta(seconds=MAMAAI_COOLDOWN_SECONDS)
        return None


def evaluate_answer(answer: str, keywords: List[str]) -> bool:
    if not answer:
        return False
    answer_lower = answer.lower()
    return any(keyword.lower() in answer_lower for keyword in keywords)


def mission_with_state(user_doc: Dict) -> List[MissionItem]:
    completed = set(user_doc.get("completed_missions", []))
    language = user_doc.get("language", "en")
    return [
        MissionItem(
            id=mission["id"],
            title=mission.get("titles", {}).get(language, mission.get("titles", {}).get("en", "Mission")),
            xp=mission["xp"],
            completed=mission["id"] in completed,
        )
        for mission in DAILY_MISSIONS
    ]


def compute_streak(last_active_raw: Optional[str], current_streak: int) -> int:
    today = date.today()
    if not last_active_raw:
        return 1

    try:
        last_active_date = datetime.fromisoformat(last_active_raw).date()
    except ValueError:
        return 1

    if last_active_date == today:
        return max(current_streak, 1)
    if last_active_date == today - timedelta(days=1):
        return current_streak + 1
    return 1


async def fetch_total_lessons() -> int:
    courses = await db.courses.find({}, {"_id": 0, "lessons": 1}).to_list(100)
    return sum(len(course.get("lessons", [])) for course in courses)


async def apply_lesson_completion(user_doc: Dict, payload: LessonCompletionRequest) -> Dict:
    course = await db.courses.find_one({"id": payload.course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    lesson = next((lesson_item for lesson_item in course.get("lessons", []) if lesson_item.get("id") == payload.lesson_id), None)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    completed_lessons = list(user_doc.get("completed_lessons", []))
    completed_courses = list(user_doc.get("completed_courses", []))
    badges = list(user_doc.get("badges", []))
    streak = int(user_doc.get("streak", 0))
    xp = int(user_doc.get("xp", 0))
    completion_key = f"{payload.course_id}:{payload.lesson_id}"

    if completion_key in completed_lessons:
        return {
            "xp": xp,
            "level": compute_level(xp),
            "streak": streak,
            "badges": badges,
            "completed_lessons": completed_lessons,
            "xp_gain": 0,
            "already_done": True,
        }

    xp_gain = 20
    if evaluate_answer(payload.answer or "", lesson.get("solution_keywords", [])):
        xp_gain += 10

    completed_lessons.append(completion_key)
    streak = compute_streak(user_doc.get("last_active_date"), streak)
    xp += xp_gain

    course_lessons = {f"{payload.course_id}:{item.get('id')}" for item in course.get("lessons", [])}
    if course_lessons and course_lessons.issubset(set(completed_lessons)) and payload.course_id not in completed_courses:
        completed_courses.append(payload.course_id)
        xp += 50
        xp_gain += 50

    if "First Steps" not in badges and len(completed_lessons) >= 1:
        badges.append("First Steps")
    if "Learning Star" not in badges and len(completed_lessons) >= 5:
        badges.append("Learning Star")
    if "Consistent Coder" not in badges and streak >= 7:
        badges.append("Consistent Coder")

    level = compute_level(xp)

    update_doc = {
        "xp": xp,
        "level": level,
        "streak": streak,
        "badges": badges,
        "completed_lessons": completed_lessons,
        "completed_courses": completed_courses,
        "last_active_date": utc_iso_now(),
        "updated_at": utc_iso_now(),
    }

    await db.users.update_one({"id": user_doc["id"]}, {"$set": update_doc})

    return {
        "xp": xp,
        "level": level,
        "streak": streak,
        "badges": badges,
        "completed_lessons": completed_lessons,
        "xp_gain": xp_gain,
        "already_done": False,
    }


@app.on_event("startup")
async def seed_courses() -> None:
    existing = await db.courses.count_documents({})
    if existing == 0:
        await db.courses.insert_many(COURSES_TEMPLATE)


@api_router.get("/")
async def root() -> Dict[str, str]:
    return {"message": "KodeMamas API is running"}


@api_router.get("/languages", response_model=List[LanguageOption])
async def get_languages() -> List[LanguageOption]:
    return [LanguageOption(**item) for item in LANGUAGE_OPTIONS]


@api_router.get("/playground/languages", response_model=List[ProgrammingLanguageOption])
async def get_programming_languages() -> List[ProgrammingLanguageOption]:
    return [ProgrammingLanguageOption(**language) for language in PROGRAMMING_LANGUAGES]


@api_router.post("/auth/signup", response_model=AuthResponse)
async def signup(payload: UserSignupRequest) -> AuthResponse:
    if payload.language not in supported_language_codes():
        raise HTTPException(status_code=400, detail="Unsupported language code")

    existing = await db.users.find_one({"phone": payload.phone}, {"_id": 0, "id": 1})
    if existing:
        raise HTTPException(status_code=400, detail="Phone number is already registered")

    user_id = str(uuid.uuid4())
    hashed_password = pwd_context.hash(payload.password)
    user_doc = {
        "id": user_id,
        "name": payload.name.strip(),
        "phone": payload.phone.strip(),
        "password_hash": hashed_password,
        "language": payload.language,
        "xp": 0,
        "level": "Beginner",
        "streak": 0,
        "badges": [],
        "completed_lessons": [],
        "completed_courses": [],
        "completed_missions": [],
        "last_active_date": "",
        "created_at": utc_iso_now(),
        "updated_at": utc_iso_now(),
    }
    await db.users.insert_one(user_doc)

    token = create_access_token(user_id)
    return AuthResponse(
        token=token,
        user=to_public_user(user_doc),
        message="Welcome to KodeMamas!",
    )


@api_router.post("/auth/login", response_model=AuthResponse)
async def login(payload: UserLoginRequest) -> AuthResponse:
    user = await db.users.find_one({"phone": payload.phone}, {"_id": 0})
    if not user or not pwd_context.verify(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid phone or password")

    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"updated_at": utc_iso_now()}},
    )

    token = create_access_token(user["id"])
    return AuthResponse(
        token=token,
        user=to_public_user(user),
        message="Login successful",
    )


@api_router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard(current_user: Dict = Depends(get_user_or_401)) -> DashboardResponse:
    total_lessons = await fetch_total_lessons()
    progress = calculate_progress(current_user, total_lessons)
    language = current_user.get("language", "en")
    welcome_template = WELCOME_MESSAGES.get(language, WELCOME_MESSAGES["en"])
    return DashboardResponse(
        welcome_message=welcome_template.format(name=current_user["name"]),
        xp=int(current_user.get("xp", 0)),
        level=current_user.get("level", "Beginner"),
        streak=int(current_user.get("streak", 0)),
        progress_percent=progress,
        badges=current_user.get("badges", []),
        completed_lessons_count=len(current_user.get("completed_lessons", [])),
        total_lessons_count=total_lessons,
        missions=mission_with_state(current_user),
    )


@api_router.post("/missions/{mission_id}/complete", response_model=CompletionResponse)
async def complete_mission(mission_id: str, current_user: Dict = Depends(get_user_or_401)) -> CompletionResponse:
    mission = next((item for item in DAILY_MISSIONS if item["id"] == mission_id), None)
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")

    completed_missions = list(current_user.get("completed_missions", []))
    if mission_id in completed_missions:
        return CompletionResponse(
            xp=int(current_user.get("xp", 0)),
            level=current_user.get("level", "Beginner"),
            streak=int(current_user.get("streak", 0)),
            badges=current_user.get("badges", []),
            completed_lessons=current_user.get("completed_lessons", []),
            message="Mission already completed",
        )

    completed_missions.append(mission_id)
    updated_xp = int(current_user.get("xp", 0)) + mission["xp"]
    updated_level = compute_level(updated_xp)

    await db.users.update_one(
        {"id": current_user["id"]},
        {
            "$set": {
                "xp": updated_xp,
                "level": updated_level,
                "completed_missions": completed_missions,
                "updated_at": utc_iso_now(),
            }
        },
    )

    return CompletionResponse(
        xp=updated_xp,
        level=updated_level,
        streak=int(current_user.get("streak", 0)),
        badges=current_user.get("badges", []),
        completed_lessons=current_user.get("completed_lessons", []),
        message="Mission completed. Great work!",
    )


@api_router.get("/courses", response_model=List[Course])
async def get_courses() -> List[Course]:
    courses = await db.courses.find({}, {"_id": 0}).sort("order", 1).to_list(50)
    return [Course(**course) for course in courses]


@api_router.get("/courses/{course_id}", response_model=Course)
async def get_course(course_id: str) -> Course:
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return Course(**course)


@api_router.get("/lessons/{course_id}/{lesson_id}", response_model=Lesson)
async def get_lesson(course_id: str, lesson_id: str) -> Lesson:
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    lesson = next((item for item in course.get("lessons", []) if item.get("id") == lesson_id), None)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return Lesson(**lesson)


@api_router.post("/lessons/complete", response_model=CompletionResponse)
async def complete_lesson(payload: LessonCompletionRequest, current_user: Dict = Depends(get_user_or_401)) -> CompletionResponse:
    result = await apply_lesson_completion(current_user, payload)
    message = "Lesson already completed" if result["already_done"] else f"Lesson completed! You earned {result['xp_gain']} XP"
    return CompletionResponse(
        xp=result["xp"],
        level=result["level"],
        streak=result["streak"],
        badges=result["badges"],
        completed_lessons=result["completed_lessons"],
        message=message,
    )


@api_router.get("/leaderboard", response_model=List[LeaderboardEntry])
async def get_leaderboard() -> List[LeaderboardEntry]:
    users = (
        await db.users.find({}, {"_id": 0, "name": 1, "xp": 1, "level": 1})
        .sort("xp", -1)
        .limit(10)
        .to_list(10)
    )
    return [
        LeaderboardEntry(
            rank=index + 1,
            name=user.get("name", "Learner"),
            xp=int(user.get("xp", 0)),
            level=user.get("level", "Beginner"),
        )
        for index, user in enumerate(users)
    ]


@api_router.get("/profile", response_model=ProfileResponse)
async def get_profile(current_user: Dict = Depends(get_user_or_401)) -> ProfileResponse:
    refreshed_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    if not refreshed_user:
        raise HTTPException(status_code=404, detail="User not found")
    return ProfileResponse(user=to_public_user(refreshed_user))


@api_router.get("/community/posts", response_model=List[CommunityPost])
async def get_posts(
    search: str = Query(default="", max_length=120),
    category: str = Query(default="all", max_length=40),
) -> List[CommunityPost]:
    query_filter: Dict = {}
    if category and category != "all":
        query_filter["category"] = category
    if search:
        query_filter["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"content": {"$regex": search, "$options": "i"}},
            {"user_name": {"$regex": search, "$options": "i"}},
        ]

    posts = await db.posts.find(query_filter, {"_id": 0}).sort("created_at", -1).to_list(200)
    normalized_posts = []
    for post in posts:
        if not post.get("category"):
            post["category"] = "general"
        normalized_posts.append(CommunityPost(**post))
    return normalized_posts


@api_router.post("/community/posts", response_model=CommunityPost)
async def create_post(payload: CommunityPostCreate, current_user: Dict = Depends(get_user_or_401)) -> CommunityPost:
    normalized_category = payload.category.strip().lower() if payload.category else "general"
    if normalized_category not in {"general", "question", "project", "help"}:
        normalized_category = "general"

    post = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "category": normalized_category,
        "title": payload.title.strip(),
        "content": payload.content.strip(),
        "created_at": utc_iso_now(),
    }
    await db.posts.insert_one(post)
    return CommunityPost(**post)


@api_router.post("/tutor/chat", response_model=TutorChatResponse)
async def chat_with_tutor(payload: TutorChatRequest, current_user: Dict = Depends(get_user_or_401)) -> TutorChatResponse:
    lang = payload.language or current_user.get("language", "en")
    learner_question = payload.message.strip()

    llm_answer = await llm_tutor_response(current_user, learner_question, lang)
    answer = llm_answer if llm_answer else build_tutor_reply(learner_question, lang)
    mode = "llm" if llm_answer else "fallback"

    question_message = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "role": "user",
        "text": learner_question,
        "created_at": utc_iso_now(),
    }
    answer_message = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "role": "assistant",
        "text": answer,
        "created_at": utc_iso_now(),
    }
    await db.tutor_messages.insert_many([question_message, answer_message])
    return TutorChatResponse(answer=answer, mode=mode)


@api_router.get("/tutor/history", response_model=List[TutorHistoryItem])
async def get_tutor_history(current_user: Dict = Depends(get_user_or_401)) -> List[TutorHistoryItem]:
    history = (
        await db.tutor_messages.find({"user_id": current_user["id"]}, {"_id": 0})
        .sort("created_at", -1)
        .limit(40)
        .to_list(40)
    )
    ordered = list(reversed(history))
    return [TutorHistoryItem(**item) for item in ordered]


@api_router.patch("/profile/language", response_model=ProfileResponse)
async def update_language(payload: LanguageUpdateRequest, current_user: Dict = Depends(get_user_or_401)) -> ProfileResponse:
    if payload.language not in supported_language_codes():
        raise HTTPException(status_code=400, detail="Unsupported language code")

    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"language": payload.language, "updated_at": utc_iso_now()}},
    )
    updated_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    return ProfileResponse(user=to_public_user(updated_user))


@api_router.get("/achievements/certificate", response_model=CertificateResponse)
async def generate_certificate(current_user: Dict = Depends(get_user_or_401)) -> CertificateResponse:
    completed_lessons = len(current_user.get("completed_lessons", []))
    completed_courses = len(current_user.get("completed_courses", []))
    return CertificateResponse(
        title="KodeMamas Learning Certificate",
        learner_name=current_user.get("name", "Learner"),
        level=current_user.get("level", "Beginner"),
        xp=int(current_user.get("xp", 0)),
        completed_lessons=completed_lessons,
        completed_courses=completed_courses,
        issued_at=utc_iso_now(),
        message="This certificate celebrates your coding progress and consistency.",
    )


@api_router.post("/offline/download/{course_id}", response_model=OfflinePackResponse)
async def download_course_pack(course_id: str) -> OfflinePackResponse:
    course = await db.courses.find_one({"id": course_id}, {"_id": 0, "lessons": 1})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    lessons = [Lesson(**lesson) for lesson in course.get("lessons", [])]
    return OfflinePackResponse(
        course_id=course_id,
        downloaded_at=utc_iso_now(),
        lessons=lessons,
    )


@api_router.post("/offline/sync", response_model=OfflineSyncResponse)
async def sync_offline_progress(payload: OfflineSyncRequest, current_user: Dict = Depends(get_user_or_401)) -> OfflineSyncResponse:
    synced_count = 0
    latest = {
        "xp": int(current_user.get("xp", 0)),
        "level": current_user.get("level", "Beginner"),
        "streak": int(current_user.get("streak", 0)),
    }

    for completion in payload.completions:
        refreshed_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
        if not refreshed_user:
            continue

        result = await apply_lesson_completion(refreshed_user, completion)
        if not result["already_done"]:
            synced_count += 1
            latest = {
                "xp": result["xp"],
                "level": result["level"],
                "streak": result["streak"],
            }

    return OfflineSyncResponse(
        synced_count=synced_count,
        xp=latest["xp"],
        level=latest["level"],
        streak=latest["streak"],
        message="Offline progress synced successfully",
    )


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client() -> None:
    client.close()