import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Flame, Medal, Trophy, BookOpen, Bot, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import api from "@/lib/api";
import { t } from "@/lib/i18n";

export const DashboardPage = ({ user, setUser, onLogout, onLanguageChange }) => {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";

  const loadData = async () => {
    try {
      const [dashboardResponse, leaderboardResponse] = await Promise.all([
        api.get("/dashboard"),
        api.get("/leaderboard"),
      ]);
      setDashboard(dashboardResponse.data);
      setLeaderboard(leaderboardResponse.data);
      setUser((prev) => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          xp: dashboardResponse.data.xp,
          level: dashboardResponse.data.level,
          streak: dashboardResponse.data.streak,
          badges: dashboardResponse.data.badges,
        };
        localStorage.setItem("kodemamas_user", JSON.stringify(updated));
        return updated;
      });
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const completeMission = async (missionId) => {
    try {
      const response = await api.post(`/missions/${missionId}/complete`);
      toast.success(response.data.message);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Unable to complete mission.");
    }
  };

  return (
    <MobileShell title={t(lang, "dashboard.title")} subtitle={dashboard?.welcome_message} user={user} onLogout={onLogout} onLanguageChange={onLanguageChange}>
      <section className="grid grid-cols-2 gap-3" data-testid="dashboard-metrics-grid">
        <Card className="rounded-2xl border-none shadow-sm" data-testid="dashboard-xp-card">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs uppercase text-muted-foreground">{t(lang, "dashboard.xp")}</p>
            <p className="text-2xl font-bold text-primary" data-testid="dashboard-xp-value">
              {dashboard ? dashboard.xp : "..."}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-none shadow-sm" data-testid="dashboard-level-card">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs uppercase text-muted-foreground">{t(lang, "dashboard.level")}</p>
            <p className="text-lg font-bold text-secondary" data-testid="dashboard-level-value">
              {dashboard ? dashboard.level : "..."}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-none shadow-sm" data-testid="dashboard-streak-card">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs uppercase text-muted-foreground">{t(lang, "dashboard.streak")}</p>
            <p className="flex items-center gap-1 text-lg font-bold" data-testid="dashboard-streak-value">
              <Flame className="h-4 w-4 text-orange-500" />
              {dashboard ? dashboard.streak : "..."} {t(lang, "dashboard.days")}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-none shadow-sm" data-testid="dashboard-progress-card">
          <CardContent className="space-y-2 p-4">
            <p className="text-xs uppercase text-muted-foreground">{t(lang, "dashboard.progress")}</p>
            <Progress value={dashboard?.progress_percent || 0} className="h-3" data-testid="dashboard-progress-bar" />
            <p className="text-sm font-semibold" data-testid="dashboard-progress-value">
              {dashboard ? `${dashboard.progress_percent}%` : "..."}
            </p>
          </CardContent>
        </Card>
      </section>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="dashboard-continue-card">
        <CardContent className="space-y-3 p-4">
          <p className="text-sm text-muted-foreground">{t(lang, "dashboard.continueText")}</p>
          <Button onClick={() => navigate("/courses")} className="min-h-[46px] w-full rounded-full bg-primary text-white" data-testid="dashboard-continue-learning-button">
            <BookOpen className="mr-2 h-4 w-4" />
            {t(lang, "dashboard.continueLearning")}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => navigate("/tutor")} className="min-h-[44px] rounded-full" data-testid="dashboard-open-tutor-button">
              <Bot className="mr-1 h-4 w-4" /> {t(lang, "shell.mamaai")}
            </Button>
            <Button variant="outline" onClick={() => navigate("/offline")} className="min-h-[44px] rounded-full" data-testid="dashboard-open-offline-button">
              <WifiOff className="mr-1 h-4 w-4" /> {t(lang, "shell.offline")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none bg-gradient-to-r from-secondary/20 to-primary/20 shadow-sm" data-testid="dashboard-weekly-challenge-card">
        <CardContent className="space-y-2 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{t(lang, "dashboard.weeklyTitle")}</p>
          <p className="text-sm font-semibold">{t(lang, "dashboard.weeklyText")}</p>
          <Progress
            value={dashboard ? Math.min(100, Math.round((dashboard.xp / 120) * 100)) : 0}
            className="h-3"
            data-testid="dashboard-weekly-challenge-progress"
          />
          <p className="text-xs text-muted-foreground" data-testid="dashboard-weekly-challenge-value">
            {dashboard ? t(lang, "dashboard.weeklyProgress", { xp: dashboard.xp }) : "..."}
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="dashboard-missions-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "dashboard.dailyMissions")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(dashboard?.missions || []).map((mission) => (
            <div key={mission.id} className="flex items-center justify-between gap-2 rounded-xl bg-muted/45 p-3" data-testid={`dashboard-mission-item-${mission.id}`}>
              <div>
                <p className="text-sm font-semibold" data-testid={`dashboard-mission-title-${mission.id}`}>
                  {mission.title}
                </p>
                <p className="text-xs text-muted-foreground" data-testid={`dashboard-mission-xp-${mission.id}`}>
                  +{mission.xp} XP
                </p>
              </div>
              <Button
                disabled={mission.completed}
                onClick={() => completeMission(mission.id)}
                className="min-h-[40px] rounded-full px-4"
                data-testid={`dashboard-mission-complete-${mission.id}`}
              >
                {mission.completed ? t(lang, "dashboard.done") : t(lang, "dashboard.complete")}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="dashboard-badges-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "dashboard.badges")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2" data-testid="dashboard-badge-list">
          {(dashboard?.badges || []).length ? (
            dashboard.badges.map((badge) => (
              <span key={badge} className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground" data-testid={`dashboard-badge-${badge.replace(/\s+/g, "-").toLowerCase()}`}>
                <Medal className="h-3 w-3" />
                {badge}
              </span>
            ))
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="dashboard-no-badges-text">
              {t(lang, "dashboard.noBadges")}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="dashboard-leaderboard-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Trophy className="h-5 w-5 text-accent-foreground" /> {t(lang, "dashboard.leaderboard")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {leaderboard.slice(0, 5).map((entry) => (
            <div key={`${entry.rank}-${entry.name}`} className="flex items-center justify-between rounded-xl bg-muted/45 p-2 text-sm" data-testid={`dashboard-leaderboard-row-${entry.rank}`}>
              <p className="font-semibold">#{entry.rank} {entry.name}</p>
              <p className="font-bold text-primary" data-testid={`dashboard-leaderboard-xp-${entry.rank}`}>
                {entry.xp} XP
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </MobileShell>
  );
};
