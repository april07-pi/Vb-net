// Centralized API client + auth context for KodeMamas
import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const API_BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;
const TOKEN_KEY = "kodemamas_token";
const LANG_KEY = "kodemamas_lang";

// AsyncStorage works on iOS, Android, and web — sufficient for our preview app.
const TokenStore = {
  async get(): Promise<string | null> {
    return AsyncStorage.getItem(TOKEN_KEY);
  },
  async set(value: string): Promise<void> {
    return AsyncStorage.setItem(TOKEN_KEY, value);
  },
  async remove(): Promise<void> {
    return AsyncStorage.removeItem(TOKEN_KEY);
  },
};

export type User = {
  id: string;
  email: string;
  name: string;
  language: string;
  xp: number;
  streak: number;
  badges: string[];
  completed_lessons: string[];
};

type AuthCtx = {
  user: User | null;
  token: string | null;
  loading: boolean;
  language: string;
  i18n: Record<string, string>;
  setLanguage: (lang: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  apiFetch: (path: string, options?: RequestInit) => Promise<any>;
};

const AuthContext = createContext<AuthCtx | undefined>(undefined);

const FALLBACK_I18N: Record<string, string> = {
  app_name: "KodeMamas",
  tagline: "Code your future, sister.",
  welcome: "Welcome",
  start_learning: "Start Learning",
  login: "Login",
  signup: "Sign Up",
  email: "Email",
  password: "Password",
  name: "Your Name",
  home: "Home",
  lessons: "Lessons",
  tutor: "Tutor",
  profile: "Profile",
  streak: "Day Streak",
  xp: "XP",
  level: "Level",
  continue_learning: "Continue Learning",
  your_tracks: "Your Tracks",
  ask_sis_kode: "Ask Sis Kode",
  tutor_intro: "Hi sisi! I'm Sis Kode. Ask me anything about coding ✨",
  send: "Send",
  complete_lesson: "Complete Lesson",
  lesson_complete: "Yebo! Lesson complete",
  next_step: "Next Step",
  logout: "Logout",
  badges: "Badges",
  completed: "Completed",
  type_message: "Type your question...",
  have_account: "Already have an account?",
  no_account: "New here?",
  choose_language: "Choose your language",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguageState] = useState<string>("en");
  const [i18n, setI18n] = useState<Record<string, string>>(FALLBACK_I18N);

  const loadI18n = async (lang: string) => {
    try {
      const res = await fetch(`${API_BASE}/i18n/${lang}`);
      const data = await res.json();
      setI18n({ ...FALLBACK_I18N, ...data });
    } catch {
      setI18n(FALLBACK_I18N);
    }
  };

  const setLanguage = async (lang: string) => {
    setLanguageState(lang);
    await AsyncStorage.setItem(LANG_KEY, lang);
    await loadI18n(lang);
  };

  const apiFetch = async (path: string, options: RequestInit = {}) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    };
    const t = token || (await TokenStore.get());
    if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ detail: "Network error" }));
      const msg =
        typeof errBody?.detail === "string" ? errBody.detail : JSON.stringify(errBody);
      throw new Error(msg);
    }
    return res.json();
  };

  const fetchMe = async (t: string) => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${t}` },
    });
    if (!res.ok) throw new Error("Auth failed");
    return res.json();
  };

  const refreshUser = async () => {
    const t = token || (await TokenStore.get());
    if (!t) return;
    try {
      const u = await fetchMe(t);
      setUser(u);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    (async () => {
      const storedLang = (await AsyncStorage.getItem(LANG_KEY)) || "en";
      setLanguageState(storedLang);
      await loadI18n(storedLang);
      const stored = await TokenStore.get();
      if (stored) {
        try {
          const u = await fetchMe(stored);
          setToken(stored);
          setUser(u);
        } catch {
          await TokenStore.remove();
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Login failed");
    await TokenStore.set(data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, language }),
    });
    const data = await res.json();
    if (!res.ok)
      throw new Error(typeof data.detail === "string" ? data.detail : "Registration failed");
    await TokenStore.set(data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const logout = async () => {
    await TokenStore.remove();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        language,
        i18n,
        setLanguage,
        login,
        register,
        logout,
        refreshUser,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
