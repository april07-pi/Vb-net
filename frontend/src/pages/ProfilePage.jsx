import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Award, BookOpenText, Flame, UserRound } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import api from "@/lib/api";
import { EN_UI_KEYS, LANGUAGES, hydrateLanguagePack, labelForLanguage } from "@/lib/i18n";
import { t } from "@/lib/i18n";

export const ProfilePage = ({ user, setUser, onLogout, onLanguageChange }) => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [generatingCertificate, setGeneratingCertificate] = useState(false);
  const [prewarmingLanguages, setPrewarmingLanguages] = useState(false);
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";

  useEffect(() => {
    const loadProfile = async () => {
      const response = await api.get("/profile");
      setProfile(response.data.user);
      setUser(response.data.user);
      localStorage.setItem("kodemamas_user", JSON.stringify(response.data.user));
    };
    loadProfile();
  }, [setUser]);

  const logout = () => {
    onLogout();
    navigate("/");
  };

  const downloadCertificate = async () => {
    setGeneratingCertificate(true);
    try {
      const response = await api.get("/achievements/certificate");
      const certificate = response.data;
      const content = [
        certificate.title,
        `${t(lang, "profile.certLearner")}: ${certificate.learner_name}`,
        `${t(lang, "profile.certLevel")}: ${certificate.level}`,
        `${t(lang, "profile.certXp")}: ${certificate.xp}`,
        `${t(lang, "profile.certCompletedLessons")}: ${certificate.completed_lessons}`,
        `${t(lang, "profile.certCompletedCourses")}: ${certificate.completed_courses}`,
        `${t(lang, "profile.certIssuedAt")}: ${new Date(certificate.issued_at).toLocaleString()}`,
        certificate.message,
      ].join("\n");

      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "kodemamas-certificate.txt";
      link.click();
      URL.revokeObjectURL(link.href);
    } finally {
      setGeneratingCertificate(false);
    }
  };

  const prewarmAllLanguages = async () => {
    const xp = profile?.xp || user?.xp || 0;
    if (xp < 50) {
      toast.error(t(lang, "profile.prewarmNeedXp"));
      return;
    }
    setPrewarmingLanguages(true);
    try {
      await Promise.all(
        LANGUAGES.map((languageItem) =>
          api
            .post(
              "/i18n/ui-pack",
              {
                language: languageItem.code,
                keys: EN_UI_KEYS,
              },
              { timeout: 120000 },
            )
            .catch(() => null),
        ),
      );

      await api.post("/translations/prewarm?language=all", null, { timeout: 120000 });
      await Promise.all(LANGUAGES.map((item) => hydrateLanguagePack(item.code)));
      toast.success(t(lang, "profile.prewarmDone"));
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to optimize language packs.");
    } finally {
      setPrewarmingLanguages(false);
    }
  };

  return (
    <MobileShell title={t(lang, "profile.title")} subtitle={t(lang, "profile.subtitle")} user={user} onLogout={logout} onLanguageChange={onLanguageChange}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="profile-summary-card">
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center gap-2">
            <UserRound className="h-5 w-5 text-primary" />
            <p className="text-lg font-bold" data-testid="profile-name-value">
              {profile?.name || user?.name}
            </p>
          </div>
          <p className="text-sm text-muted-foreground" data-testid="profile-language-value">
            {t(lang, "profile.language")}: {labelForLanguage(profile?.language || user?.language || "en")}
          </p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-muted/45 p-2" data-testid="profile-xp-block">
              <p className="text-xs text-muted-foreground">{t(lang, "metrics.xp")}</p>
              <p className="font-bold text-primary" data-testid="profile-xp-value">
                {profile?.xp || user?.xp || 0}
              </p>
            </div>
            <div className="rounded-xl bg-muted/45 p-2" data-testid="profile-level-block">
              <p className="text-xs text-muted-foreground">{t(lang, "metrics.level")}</p>
              <p className="font-bold text-secondary" data-testid="profile-level-value">
                {profile?.level || user?.level || "Beginner"}
              </p>
            </div>
            <div className="rounded-xl bg-muted/45 p-2" data-testid="profile-streak-block">
              <p className="text-xs text-muted-foreground">{t(lang, "metrics.streak")}</p>
              <p className="flex items-center justify-center gap-1 font-bold" data-testid="profile-streak-value">
                <Flame className="h-4 w-4 text-orange-500" />
                {profile?.streak || user?.streak || 0}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="profile-badges-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Award className="h-5 w-5 text-accent-foreground" />
            {t(lang, "profile.badges")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2" data-testid="profile-badge-list">
          {(profile?.badges || user?.badges || []).length ? (
            (profile?.badges || user?.badges || []).map((badge) => (
              <span key={badge} className="rounded-full bg-accent px-3 py-1 text-xs font-semibold" data-testid={`profile-badge-${badge.replace(/\s+/g, "-").toLowerCase()}`}>
                {badge}
              </span>
            ))
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="profile-no-badges-text">
              {t(lang, "profile.noBadges")}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="profile-courses-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookOpenText className="h-5 w-5 text-primary" />
            {t(lang, "profile.courses")}
          </CardTitle>
        </CardHeader>
        <CardContent data-testid="profile-completed-courses-list">
          {(profile?.completed_courses || user?.completed_courses || []).length ? (
            <ul className="list-inside list-disc space-y-1 text-sm">
              {(profile?.completed_courses || user?.completed_courses || []).map((courseId) => (
                <li key={courseId} data-testid={`profile-completed-course-${courseId}`}>
                  {courseId}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="profile-no-courses-text">
              {t(lang, "profile.noCourses")}
            </p>
          )}
        </CardContent>
      </Card>

      <Button onClick={downloadCertificate} className="min-h-[44px] w-full rounded-full bg-secondary text-white" data-testid="profile-download-certificate-button">
        {generatingCertificate ? t(lang, "profile.preparingCert") : t(lang, "profile.downloadCert")}
      </Button>

      <Button
        onClick={prewarmAllLanguages}
        className="min-h-[44px] w-full rounded-full bg-primary text-white"
        disabled={prewarmingLanguages}
        data-testid="profile-prewarm-languages-button"
      >
        {prewarmingLanguages ? t(lang, "profile.prewarming") : t(lang, "profile.prewarm")}
      </Button>

      <Button onClick={logout} variant="outline" className="min-h-[44px] w-full rounded-full" data-testid="profile-logout-button">
        {t(lang, "shell.logout")}
      </Button>
    </MobileShell>
  );
};
