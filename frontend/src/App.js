import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster, toast } from "sonner";
import "@/App.css";
import api, { applyAuthToken } from "@/lib/api";
import { clearOfflineQueue, getOfflineQueue } from "@/lib/offline";
import { hydrateLanguagePack, t } from "@/lib/i18n";
import { AuthPage } from "@/pages/AuthPage";
import { CommunityPage } from "@/pages/CommunityPage";
import { CoursesPage } from "@/pages/CoursesPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { LessonPage } from "@/pages/LessonPage";
import { OfflinePage } from "@/pages/OfflinePage";
import { PlaygroundPage } from "@/pages/PlaygroundPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { TutorPage } from "@/pages/TutorPage";
import { ModerationDashboardPage } from "@/pages/ModerationDashboardPage";

const TOKEN_KEY = "kodemamas_token";
const USER_KEY = "kodemamas_user";

const ProtectedRoute = ({ isAuthenticated, children }) => {
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return children;
};

function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [i18nTick, setI18nTick] = useState(0);
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  });

  const isAuthenticated = Boolean(token);

  useEffect(() => {
    applyAuthToken(token);
  }, [token, user]);

  useEffect(() => {
    const activeLanguage = user?.language || localStorage.getItem("kodemamas_language") || "en";
    hydrateLanguagePack(activeLanguage);
  }, [user, i18nTick]);

  useEffect(() => {
    const activeLanguage = user?.language || localStorage.getItem("kodemamas_language") || "en";
    if (activeLanguage === "en") return undefined;

    const retryTimer = window.setInterval(() => {
      hydrateLanguagePack(activeLanguage);
    }, 20000);

    return () => window.clearInterval(retryTimer);
  }, [user]);

  useEffect(() => {
    const handler = () => setI18nTick((prev) => prev + 1);
    window.addEventListener("kodemamas-i18n-updated", handler);
    return () => window.removeEventListener("kodemamas-i18n-updated", handler);
  }, []);

  useEffect(() => {
    const syncProfile = async () => {
      if (!token) return;
      try {
        const response = await api.get("/profile");
        localStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
        setUser(response.data.user);
      } catch {
        // keep existing local session data
      }
    };
    syncProfile();
  }, [token]);

  const onAuthSuccess = useCallback((payload) => {
    localStorage.setItem(TOKEN_KEY, payload.token);
    localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
    localStorage.setItem("kodemamas_language", payload.user.language || "en");
    applyAuthToken(payload.token);
    setToken(payload.token);
    setUser(payload.user);
  }, []);

  const onLanguageChange = useCallback(
    async (languageCode) => {
      if (!token) return;
      const response = await api.patch("/profile/language", { language: languageCode });
      const updated = response.data.user;
      localStorage.setItem(USER_KEY, JSON.stringify(updated));
      localStorage.setItem("kodemamas_language", updated.language || languageCode);
      setUser(updated);
    },
    [token],
  );

  const onLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken("");
    setUser(null);
    applyAuthToken("");
  }, []);

  const syncQueuedProgress = useCallback(async () => {
    if (!token) return;
    const queue = getOfflineQueue();
    if (!queue.length) return;
    try {
      const response = await api.post("/offline/sync", { completions: queue });
      clearOfflineQueue();
      toast.success(
        t(user?.language || localStorage.getItem("kodemamas_language") || "en", "app.synced", {
          count: response.data.synced_count,
        }),
      );
      setUser((prev) => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          xp: response.data.xp,
          level: response.data.level,
          streak: response.data.streak,
        };
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
        return updated;
      });
    } catch (error) {
      console.error("Offline sync failed", error);
    }
  }, [token]);

  useEffect(() => {
    const handler = () => syncQueuedProgress();
    window.addEventListener("online", handler);
    handler();
    return () => window.removeEventListener("online", handler);
  }, [syncQueuedProgress]);

  const sharedProtectedProps = useMemo(
    () => ({ user, setUser, onLogout, onSync: syncQueuedProgress, onLanguageChange }),
    [onLanguageChange, onLogout, syncQueuedProgress, user],
  );

  return (
    <div className="min-h-screen bg-background">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage onAuthSuccess={onAuthSuccess} />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <DashboardPage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/courses"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <CoursesPage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lesson/:courseId/:lessonId"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <LessonPage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/playground"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <PlaygroundPage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutor"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <TutorPage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <CommunityPage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <ProfilePage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/offline"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <OfflinePage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/moderation"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated}>
                <ModerationDashboardPage {...sharedProtectedProps} />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/"} replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors closeButton />
    </div>
  );
}

export default App;
