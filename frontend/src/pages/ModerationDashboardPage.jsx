import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BarChart3, ShieldAlert } from "lucide-react";
import api from "@/lib/api";
import { t } from "@/lib/i18n";
import { MobileShell } from "@/components/layout/MobileShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const ModerationDashboardPage = ({ user, onLogout, onLanguageChange }) => {
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";
  const [analytics, setAnalytics] = useState(null);
  const [flaggedPosts, setFlaggedPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const canModerate = (user?.xp || 0) >= 250;

  const loadModerationData = async () => {
    if (!canModerate) return;
    setLoading(true);
    try {
      const [analyticsResponse, queueResponse] = await Promise.all([
        api.get("/community/moderation/analytics"),
        api.get("/community/moderation/posts", { params: { status_filter: "all", category: "all", search: "" } }),
      ]);
      setAnalytics(analyticsResponse.data);
      setFlaggedPosts(queueResponse.data.slice(0, 20));
    } catch {
      toast.error(t(lang, "moderation.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModerationData();
  }, [canModerate]);

  if (!canModerate) {
    return (
      <MobileShell
        title={t(lang, "moderation.title")}
        subtitle={t(lang, "moderation.subtitle")}
        user={user}
        onLogout={onLogout}
        onLanguageChange={onLanguageChange}
      >
        <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-access-card">
          <CardContent className="flex items-center gap-2 p-4 text-sm text-muted-foreground" data-testid="moderation-access-denied-text">
            <ShieldAlert className="h-4 w-4 text-primary" />
            {t(lang, "moderation.accessDenied")}
          </CardContent>
        </Card>
      </MobileShell>
    );
  }

  return (
    <MobileShell
      title={t(lang, "moderation.title")}
      subtitle={t(lang, "moderation.subtitle")}
      user={user}
      onLogout={onLogout}
      onLanguageChange={onLanguageChange}
    >
      <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-refresh-card">
        <CardContent className="p-4">
          <Button className="min-h-[42px] rounded-full" onClick={loadModerationData} disabled={loading} data-testid="moderation-refresh-button">
            {loading ? t(lang, "moderation.refreshing") : t(lang, "moderation.refresh")}
          </Button>
        </CardContent>
      </Card>

      {analytics ? (
        <>
          <section className="grid grid-cols-2 gap-3" data-testid="moderation-metrics-grid">
            <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-total-posts-card">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{t(lang, "moderation.totalPosts")}</p>
                <p className="text-2xl font-bold">{analytics.total_posts}</p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-total-reports-card">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{t(lang, "moderation.totalReports")}</p>
                <p className="text-2xl font-bold text-primary">{analytics.total_reports}</p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-hidden-posts-card">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{t(lang, "moderation.hiddenPosts")}</p>
                <p className="text-xl font-bold text-amber-600">{analytics.hidden_posts}</p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-removed-posts-card">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{t(lang, "moderation.removedPosts")}</p>
                <p className="text-xl font-bold text-red-600">{analytics.removed_posts}</p>
              </CardContent>
            </Card>
          </section>

          <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-daily-trend-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BarChart3 className="h-5 w-5 text-primary" />
                {t(lang, "moderation.dailyTrend")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2" data-testid="moderation-daily-trend-list">
              {analytics.daily_trend.map((row) => {
                const maxValue = Math.max(1, analytics.total_posts);
                const width = Math.max(8, Math.round((row.posts / maxValue) * 100));
                return (
                  <div key={row.date} className="space-y-1 rounded-xl bg-muted/45 p-2" data-testid={`moderation-trend-${row.date}`}>
                    <div className="flex items-center justify-between text-xs">
                      <span>{row.date}</span>
                      <span>{t(lang, "moderation.posts")}: {row.posts} • {t(lang, "moderation.reports")}: {row.reports}</span>
                    </div>
                    <div className="h-2 rounded bg-stone-200">
                      <div className="h-2 rounded bg-primary" style={{ width: `${width}%` }} />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-top-categories-card">
            <CardHeader>
              <CardTitle className="text-lg">{t(lang, "moderation.topCategories")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2" data-testid="moderation-top-categories-list">
              {analytics.top_reported_categories.length ? (
                analytics.top_reported_categories.map((category) => (
                  <div key={category.category} className="flex items-center justify-between rounded-xl bg-muted/45 p-2 text-sm" data-testid={`moderation-category-${category.category}`}>
                    <span className="font-semibold">{category.category}</span>
                    <span>{t(lang, "moderation.posts")}: {category.posts_count} • {t(lang, "moderation.reports")}: {category.reports_count}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground" data-testid="moderation-no-categories-text">{t(lang, "moderation.noData")}</p>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-reporter-activity-card">
            <CardHeader>
              <CardTitle className="text-lg">{t(lang, "moderation.reporterActivity")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2" data-testid="moderation-reporter-activity-list">
              {analytics.reporter_activity.length ? (
                analytics.reporter_activity.map((reporter) => (
                  <div key={reporter.user_id} className="flex items-center justify-between rounded-xl bg-muted/45 p-2 text-sm" data-testid={`moderation-reporter-${reporter.user_id}`}>
                    <span className="font-semibold">{reporter.user_name}</span>
                    <span>{reporter.reports_count} {t(lang, "moderation.reportsLabel")}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground" data-testid="moderation-no-reporter-activity-text">{t(lang, "moderation.noData")}</p>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-none shadow-sm" data-testid="moderation-queue-card">
            <CardHeader>
              <CardTitle className="text-lg">{t(lang, "moderation.queueSnapshot")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2" data-testid="moderation-queue-list">
              {flaggedPosts.length ? (
                flaggedPosts.map((post) => (
                  <div key={post.id} className="rounded-xl bg-muted/45 p-2 text-sm" data-testid={`moderation-queue-post-${post.id}`}>
                    <p className="font-semibold">{post.title}</p>
                    <p className="text-xs text-muted-foreground">{t(lang, "moderation.status")}: {post.status} • {t(lang, "moderation.reports")}: {post.report_count}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground" data-testid="moderation-queue-empty-text">{t(lang, "moderation.noData")}</p>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </MobileShell>
  );
};
