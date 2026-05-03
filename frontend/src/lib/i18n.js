export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zu", label: "isiZulu" },
  { code: "xh", label: "isiXhosa" },
  { code: "st", label: "Sesotho" },
  { code: "tn", label: "Setswana" },
  { code: "af", label: "Afrikaans" },
  { code: "nso", label: "Sepedi" },
  { code: "ss", label: "siSwati" },
  { code: "ts", label: "Xitsonga" },
  { code: "ve", label: "Tshivenda" },
  { code: "nr", label: "isiNdebele" },
];

const EN = {
  "shell.dashboard": "Dashboard",
  "shell.courses": "Courses",
  "shell.playground": "Playground",
  "shell.mamaai": "MamaAI",
  "shell.community": "Community",
  "shell.offline": "Offline",
  "shell.profile": "Profile",
  "shell.moderation": "Moderation",
  "shell.logout": "Logout",
  "shell.switchLanguage": "Switch language",
  "shell.languageChangeError": "Unable to switch language right now.",
  "landing.tagline": "Teaching Township Mothers and Girls to Code",
  "landing.mission": "Empowering women with practical digital skills and confidence.",
  "landing.chooseLanguage": "Choose your language",
  "landing.startLearning": "Start Learning",
  "landing.login": "Login",
  "landing.feature1Title": "Gamified Learning",
  "landing.feature1Text": "Earn XP, badges, levels, and keep your coding streak alive every day.",
  "landing.feature2Title": "Low Data + Offline Friendly",
  "landing.feature2Text": "Download lessons, study offline, and sync your progress when internet returns.",
  "landing.feature3Title": "Sisterhood Community",
  "landing.feature3Text": "Ask questions, share projects, and learn together with township mothers and girls.",
  "auth.signupTitle": "Create your KodeMamas account",
  "auth.loginTitle": "Welcome back Mama",
  "auth.subtitle": "Simple mobile signup with your phone number.",
  "auth.fullName": "Full name",
  "auth.phone": "Phone number",
  "auth.password": "Password",
  "auth.preferredLanguage": "Preferred language",
  "auth.signUp": "Sign up",
  "auth.login": "Login",
  "auth.wait": "Please wait...",
  "auth.switchToLogin": "Already have an account? Login",
  "auth.switchToSignup": "Need an account? Sign up",
  "auth.lowData": "Designed for low data usage and slower connections.",
  "auth.error": "Unable to authenticate. Please check your details.",
  "dashboard.title": "Learner Dashboard",
  "dashboard.xp": "XP Points",
  "dashboard.level": "Level",
  "dashboard.streak": "Streak",
  "dashboard.progress": "Progress",
  "dashboard.days": "days",
  "dashboard.continueText": "Continue your lessons and level up faster.",
  "dashboard.continueLearning": "Continue Learning",
  "dashboard.dailyMissions": "Daily coding missions",
  "dashboard.complete": "Complete",
  "dashboard.done": "Done",
  "dashboard.badges": "Badges",
  "dashboard.noBadges": "Complete lessons to earn your first badge.",
  "dashboard.leaderboard": "Weekly Leaderboard",
  "dashboard.weeklyTitle": "Weekly challenge",
  "dashboard.weeklyText": "Reach 120 XP this week and unlock “Township Trailblazer” badge.",
  "dashboard.weeklyProgress": "{{xp}} / 120 XP",
  "courses.title": "Courses",
  "courses.subtitle": "Choose your learning path",
  "courses.lessonsComplete": "lessons complete",
  "courses.start": "Start Course",
  "courses.download": "Download Pack",
  "courses.completed": "Completed",
  "courses.pending": "Pending",
  "courses.error": "Unable to load courses right now.",
  "courses.downloadSuccess": "Course pack downloaded for offline learning.",
  "courses.search": "Search courses or lessons",
  "courses.resume": "Resume where you left off",
  "lesson.subtitle": "Step-by-step learning",
  "lesson.loading": "Loading lesson content...",
  "lesson.offline": "You are offline. Progress will sync later.",
  "lesson.explanation": "Simple Explanation",
  "lesson.codeExample": "Code Example",
  "lesson.exercise": "Interactive Exercise",
  "lesson.answerPlaceholder": "Type your answer here",
  "lesson.check": "Check Exercise",
  "lesson.complete": "Complete + Earn XP",
  "lesson.feedbackGood": "Good job! You used the right coding idea.",
  "lesson.feedbackTry": "Nice try. Add the key coding terms from the example.",
  "lesson.feedbackContinue": "Great effort! Continue practicing.",
  "lesson.offlineNotAvailable": "Lesson not available offline yet. Download the course pack first.",
  "lesson.savedOffline": "Saved offline. It will sync when internet returns.",
  "lesson.steps": "Step-by-step path",
  "lesson.video": "Detailed lesson video",
  "lesson.openVideo": "Open video lesson",
  "lesson.worksheet": "Worksheet",
  "lesson.downloadWorksheet": "Download worksheet",
  "lesson.quiz": "Mini Quiz",
  "lesson.quizPick": "Choose one option",
  "lesson.quizSubmit": "Check quiz answer",
  "lesson.quizCorrect": "Correct! Great job.",
  "lesson.quizWrong": "Not yet. Try again with the best learning step.",
  "playground.title": "Coding Playground",
  "playground.subtitle": "Practice HTML, JavaScript, CSS & Visual Basic",
  "playground.try": "Try your code",
  "playground.run": "Run Code",
  "playground.reset": "Reset Template",
  "playground.output": "Output",
  "playground.placeholder": "Your output will appear here.",
  "playground.resetDone": "Template reset.",
  "playground.cssTip": "CSS looks good! Pair this with HTML in the HTML playground template to style your page.",
  "playground.jsDone": "JavaScript ran successfully. Check browser console too.",
  "playground.vbGood": "Visual Basic structure looks good! Your code uses variables and a message box.",
  "playground.vbTip": "Tip: Use Dim for variables and MsgBox to show output.",
  "playground.sandboxBlocked": "Blocked for safety: this code uses restricted browser APIs.",
  "playground.sandboxTimeout": "Execution stopped for safety (time limit reached).",
  "playground.sandboxResult": "Safe run complete.",
  "playground.sandboxHtmlSafe": "HTML preview is sanitized for safety.",
  "playground.vbScore": "Validator score: {{score}}/100",
  "playground.vbLevel": "Validator level: {{level}}",
  "playground.vbChecklist": "Visual Basic checklist",
  "playground.vbHint": "Hint: {{hint}}",
  "playground.vbNeedDim": "Add a proper variable declaration (Dim name As Type).",
  "playground.vbNeedAssign": "Assign a value to your variable using =.",
  "playground.vbNeedOutput": "Show output with MsgBox(...).",
  "playground.vbNeedCondition": "Try adding an If ... Then ... End If block.",
  "playground.vbNeedMath": "Try at least one arithmetic expression (+, -, *, /).",
  "playground.vbCheckDim": "Dim variable declaration",
  "playground.vbCheckAssign": "Value assignment",
  "playground.vbCheckOutput": "MsgBox output",
  "playground.vbCheckCondition": "If/Then condition",
  "playground.vbCheckMath": "Arithmetic expression",
  "tutor.title": "MamaAI Tutor",
  "tutor.subtitle": "Friendly beginner coding assistant",
  "tutor.header": "Ask questions in simple words. I explain step by step.",
  "tutor.chat": "Chat",
  "tutor.suggestion1": "What is coding?",
  "tutor.suggestion2": "Explain HTML",
  "tutor.suggestion3": "Help me fix my code",
  "tutor.intro": "Hello Mama! I am MamaAI. I can explain coding in simple words and help fix beginner code.",
  "tutor.typing": "MamaAI is typing...",
  "tutor.placeholder": "Type your coding question...",
  "tutor.error": "MamaAI is busy right now. Please try again.",
  "tutor.modeLlm": "AI Powered",
  "tutor.modeFallback": "Smart Fallback",
  "community.title": "Community",
  "community.subtitle": "Ask, share, and help each other",
  "community.create": "Share a question or project",
  "community.inputTitle": "Post title",
  "community.inputContent": "What are you learning today?",
  "community.post": "Share with Community",
  "community.posting": "Posting...",
  "community.latest": "Latest discussions",
  "community.empty": "No posts yet. Start the first conversation!",
  "community.errorLoad": "Could not load community posts.",
  "community.errorCreate": "Unable to share post.",
  "community.success": "Post shared with the community!",
  "community.validation": "Please add a title and message.",
  "community.search": "Search posts",
  "community.searchButton": "Search",
  "community.category.all": "all",
  "community.category.general": "general",
  "community.category.question": "question",
  "community.category.project": "project",
  "community.category.help": "help",
  "community.report": "Report",
  "community.reported": "Reported",
  "community.reportPrompt": "Why are you reporting this post?",
  "community.reportSuccess": "Report submitted. Thank you.",
  "community.reportFailure": "Unable to submit report.",
  "community.reportCount": "Reports: {{count}}",
  "community.postHidden": "This post is hidden for moderation review.",
  "community.moderateRestore": "Restore",
  "community.moderateHide": "Hide",
  "community.moderateRemove": "Remove",
  "community.moderationSuccess": "Moderation action applied.",
  "community.moderationFailure": "Moderation action failed.",
  "community.moderationOn": "Open moderation queue",
  "community.moderationOff": "Exit moderation queue",
  "community.loadingAction": "Working...",
  "profile.title": "Profile",
  "profile.subtitle": "Track your achievements",
  "profile.language": "Language",
  "profile.badges": "Badges",
  "profile.noBadges": "No badges yet. Keep learning to unlock your first one.",
  "profile.courses": "Completed courses",
  "profile.noCourses": "You have not completed a full course yet.",
  "profile.downloadCert": "Download Achievement Certificate",
  "profile.preparingCert": "Preparing certificate...",
  "profile.prewarm": "Optimize all language lesson packs",
  "profile.prewarming": "Optimizing language packs...",
  "profile.prewarmDone": "Language packs are optimized for all 11 SA languages.",
  "profile.prewarmNeedXp": "Earn at least 50 XP to optimize all language packs.",
  "profile.certLearner": "Learner",
  "profile.certLevel": "Level",
  "profile.certXp": "XP",
  "profile.certCompletedLessons": "Completed Lessons",
  "profile.certCompletedCourses": "Completed Courses",
  "profile.certIssuedAt": "Issued At",
  "offline.title": "Offline Learning",
  "offline.subtitle": "Download and sync course progress",
  "offline.online": "You are online",
  "offline.offline": "You are offline",
  "offline.refresh": "Refresh",
  "offline.pending": "Pending lesson sync",
  "offline.waiting": "{{count}} lesson(s) waiting to sync.",
  "offline.syncNow": "Sync now",
  "offline.syncError": "Internet is offline. Sync will run when connection returns.",
  "offline.downloaded": "Downloaded course packs",
  "offline.none": "No downloaded packs yet. Go to Courses and tap “Download Pack”.",
  "app.synced": "Synced {{count}} offline lessons.",
  "metrics.xp": "XP",
  "metrics.level": "Level",
  "metrics.streak": "Streak",
  "moderation.title": "Moderation Analytics",
  "moderation.subtitle": "Trust & safety overview for community health",
  "moderation.totalPosts": "Total posts",
  "moderation.totalReports": "Total reports",
  "moderation.hiddenPosts": "Hidden posts",
  "moderation.removedPosts": "Removed posts",
  "moderation.visiblePosts": "Visible posts",
  "moderation.dailyTrend": "Daily moderation trend (7 days)",
  "moderation.reporterActivity": "Reporter activity",
  "moderation.topCategories": "Top reported categories",
  "moderation.posts": "Posts",
  "moderation.reports": "Reports",
  "moderation.hidden": "Hidden",
  "moderation.accessDenied": "You need at least 250 XP to view moderation analytics.",
  "moderation.noData": "No moderation data yet.",
  "moderation.refresh": "Refresh moderation analytics",
  "moderation.refreshing": "Refreshing...",
  "moderation.error": "Unable to load moderation analytics right now.",
  "moderation.queueSnapshot": "Moderation queue snapshot",
  "moderation.status": "Status",
  "moderation.reportsLabel": "reports",
};

export const EN_UI_KEYS = EN;

const LOCALIZED = {
  zu: {
    "landing.startLearning": "Qala Ukufunda",
    "landing.login": "Ngena",
    "landing.chooseLanguage": "Khetha ulimi lwakho",
    "landing.tagline": "Sifundisa omama namantombazane ase lokishini ukubhala ikhodi",
    "landing.mission": "Sinika abesifazane amakhono edijithali nokuzethemba.",
    "shell.logout": "Phuma",
    "auth.signUp": "Bhalisa",
    "auth.login": "Ngena",
    "dashboard.title": "Ibhodi Lomfundi",
  },
  xh: {
    "landing.startLearning": "Qalisa Ukufunda",
    "landing.login": "Ngena",
    "landing.chooseLanguage": "Khetha ulwimi lwakho",
    "landing.tagline": "Sifundisa oomama namantombazana ukubhala ikhowudi",
    "landing.mission": "Sakha izakhono zedijithali kubasetyhini noluntu.",
    "shell.logout": "Phuma",
    "auth.signUp": "Bhalisa",
    "dashboard.title": "Ideshibhodi yoMfundi",
  },
  st: {
    "landing.startLearning": "Qala ho Ithuta",
    "landing.login": "Kena",
    "landing.chooseLanguage": "Kgetha puo ya hao",
    "landing.tagline": "Re ruta bo mme le banana ho etsa coding",
    "landing.mission": "Re matlafatsa basadi ka bokgoni ba dijithale.",
    "shell.logout": "Tsoa",
    "auth.signUp": "Ngodisa",
    "dashboard.title": "Dasheboto ya Moithuti",
  },
  tn: {
    "landing.startLearning": "Simolola go Ithuta",
    "landing.login": "Tsena",
    "landing.chooseLanguage": "Tlhopha puo ya gago",
    "landing.tagline": "Re ruta bomme le basetsana go dira coding",
    "landing.mission": "Re matlafatsa basadi ka bokgoni jwa digital.",
    "shell.logout": "Tswa",
    "auth.signUp": "Ngodisa",
    "dashboard.title": "Dashboard ya Moithuti",
  },
  af: {
    "landing.startLearning": "Begin Leer",
    "landing.login": "Teken In",
    "landing.chooseLanguage": "Kies jou taal",
    "shell.logout": "Teken uit",
    "auth.signUp": "Registreer",
    "dashboard.title": "Leerder Paneelbord",
  },
  nso: {
    "landing.startLearning": "Thoma go Ithuta",
    "landing.login": "Tsena",
    "landing.chooseLanguage": "Kgetha polelo ya gago",
    "shell.logout": "Tswa",
    "auth.signUp": "Ngwadiša",
    "dashboard.title": "Boto ya Moithuti",
  },
  ss: {
    "landing.startLearning": "Calisa Kufundza",
    "landing.login": "Ngena",
    "landing.chooseLanguage": "Khetsa lulwimi lwakho",
    "shell.logout": "Phuma",
    "auth.signUp": "Bhalisa",
    "dashboard.title": "Ibhodi Yemfundi",
  },
  ts: {
    "landing.startLearning": "Sungula Ku Dyondza",
    "landing.login": "Nghena",
    "landing.chooseLanguage": "Hlawula ririmi ra wena",
    "shell.logout": "Huma",
    "auth.signUp": "Tsarisa",
    "dashboard.title": "Dashboard ya Mudyondzi",
  },
  ve: {
    "landing.startLearning": "Thoma u guda",
    "landing.login": "Dzhena",
    "landing.chooseLanguage": "Nangani luambo",
    "shell.logout": "Bva",
    "auth.signUp": "Nwala",
    "dashboard.title": "Bodo ya Mugudi",
  },
  nr: {
    "landing.startLearning": "Thoma Ukufunda",
    "landing.login": "Ngena",
    "landing.chooseLanguage": "Khetha ilimi lakho",
    "shell.logout": "Phuma",
    "auth.signUp": "Bhalisa",
    "dashboard.title": "Ideshibhodi Yomfundi",
  },
};

const RUNTIME_PACK_PREFIX = "kodemamas_ui_pack_";
const runtimePacks = {};

const loadRuntimePack = (lang) => {
  if (runtimePacks[lang]) return runtimePacks[lang];
  try {
    const raw = localStorage.getItem(`${RUNTIME_PACK_PREFIX}${lang}`);
    runtimePacks[lang] = raw ? JSON.parse(raw) : {};
  } catch {
    runtimePacks[lang] = {};
  }
  return runtimePacks[lang];
};

export const hydrateLanguagePack = async (lang) => {
  const code = lang || "en";
  if (code === "en") return;

  const cached = loadRuntimePack(code);
  const existingKeys = Object.keys(cached || {});
  const sentinelKeys = ["shell.dashboard", "shell.community", "landing.startLearning"];
  const translatedSignals = sentinelKeys.filter(
    (key) => cached?.[key] && cached[key] !== EN[key],
  ).length;

  if (
    existingKeys.length >= Math.floor(Object.keys(EN).length * 0.95)
    && translatedSignals >= 2
  ) {
    return;
  }

  try {
    const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/i18n/ui-pack`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        language: code,
        keys: EN,
      }),
    });
    if (!response.ok) return;
    const payload = await response.json();
    const pack = payload?.values || {};
    const isReady = Boolean(payload?.ready);

    if (!isReady) {
      return;
    }

    runtimePacks[code] = pack;
    localStorage.setItem(`${RUNTIME_PACK_PREFIX}${code}`, JSON.stringify(pack));
    window.dispatchEvent(new CustomEvent("kodemamas-i18n-updated", { detail: { language: code } }));
  } catch {
    // silent fallback to EN
  }
};

export const t = (lang, key, vars = {}) => {
  const dictionary = LOCALIZED[lang] || {};
  const runtime = lang ? loadRuntimePack(lang) : {};
  const template = dictionary[key] || runtime[key] || EN[key] || key;
  return Object.entries(vars).reduce(
    (value, [name, replacement]) => value.replace(`{{${name}}}`, String(replacement)),
    template,
  );
};

export const getCopy = (lang) => ({
  tagline: t(lang, "landing.tagline"),
  startLearning: t(lang, "landing.startLearning"),
  login: t(lang, "landing.login"),
  mission: t(lang, "landing.mission"),
});

export const labelForLanguage = (code) =>
  LANGUAGES.find((lang) => lang.code === code)?.label || "English";
