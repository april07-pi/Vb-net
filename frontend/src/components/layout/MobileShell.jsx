import { House, BookOpen, Bot, Users, User, LogOut, WifiOff, Code, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LANGUAGES, hydrateLanguagePack, labelForLanguage } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { toast } from "sonner";

const quickLinks = [
  { to: "/dashboard", labelKey: "shell.dashboard", icon: House },
  { to: "/courses", labelKey: "shell.courses", icon: BookOpen },
  { to: "/playground", labelKey: "shell.playground", icon: Code },
  { to: "/tutor", labelKey: "shell.mamaai", icon: Bot },
  { to: "/community", labelKey: "shell.community", icon: Users },
  { to: "/offline", labelKey: "shell.offline", icon: WifiOff },
  { to: "/profile", labelKey: "shell.profile", icon: User },
  { to: "/moderation", labelKey: "shell.moderation", icon: ShieldCheck, moderatorOnly: true },
];

const bottomLinks = quickLinks.filter((item) => ["/dashboard", "/courses", "/tutor", "/community", "/profile"].includes(item.to));

export const MobileShell = ({ title, subtitle, user, onLogout, onLanguageChange, children }) => {
  const location = useLocation();
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";
  const isModerator = (user?.xp || 0) >= 250;
  const visibleQuickLinks = quickLinks.filter((item) => !item.moderatorOnly || isModerator);

  const handleLanguageChange = async (event) => {
    const selected = event.target.value;
    try {
      if (onLanguageChange) {
        await onLanguageChange(selected);
      } else {
        localStorage.setItem("kodemamas_language", selected);
      }
      hydrateLanguagePack(selected);
    } catch {
      toast.error(t(lang, "shell.languageChangeError"));
    }
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl pb-24 animate-fade" data-testid="mobile-shell-container">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-background/95 backdrop-blur" data-testid="mobile-shell-header">
        <div className="px-4 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-secondary" data-testid="brand-label">
                KodeMamas
              </p>
              <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">
                {title}
              </h1>
              {subtitle ? (
                <p className="text-sm text-muted-foreground" data-testid="page-subtitle">
                  {subtitle}
                </p>
              ) : null}
            </div>
            <div className="space-y-2 text-right">
              <p className="text-xs font-semibold text-secondary" data-testid="header-language">
                {labelForLanguage(user?.language || "en")}
              </p>
              <label className="sr-only" htmlFor="header-language-select" data-testid="header-language-select-label">
                {t(lang, "shell.switchLanguage")}
              </label>
              <select
                id="header-language-select"
                value={user?.language || lang}
                onChange={handleLanguageChange}
                className="min-h-[36px] rounded-full border border-stone-300 bg-white px-2 py-1 text-xs"
                data-testid="header-language-select"
              >
                {LANGUAGES.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Button
                variant="outline"
                size="sm"
                onClick={onLogout}
                className="rounded-full border-primary text-primary hover:bg-primary/10"
                data-testid="header-logout-button"
              >
                <LogOut className="mr-1 h-4 w-4" />
                {t(lang, "shell.logout")}
              </Button>
            </div>
          </div>
          <nav className="mt-4 flex flex-wrap gap-2" data-testid="quick-links-nav">
            {visibleQuickLinks.map((item) => {
              const Icon = item.icon;
              const active = location.pathname.startsWith(item.to);
              const label = t(lang, item.labelKey);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                    active ? "bg-primary text-white" : "bg-white text-foreground hover:bg-accent/35"
                  }`}
                  data-testid={`quick-link-${item.labelKey.replace('shell.', '')}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="space-y-6 px-4 py-6" data-testid="mobile-shell-main-content">
        {children}
      </main>

      <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 mx-auto flex max-w-3xl items-center justify-around border-t border-stone-200 bg-white/95 px-2 pt-2 backdrop-blur" data-testid="bottom-navigation">
        {bottomLinks.map((item) => {
          const Icon = item.icon;
          const active = location.pathname.startsWith(item.to);
          const label = t(lang, item.labelKey);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                active ? "text-primary" : "text-muted-foreground hover:text-primary"
              }`}
              data-testid={`bottom-nav-${item.labelKey.replace('shell.', '')}`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
