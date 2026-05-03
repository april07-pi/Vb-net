import { ArrowRight, Trophy, Wifi, HeartHandshake } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LANGUAGES, getCopy, hydrateLanguagePack, t } from "@/lib/i18n";

const heroImage =
  "https://images.unsplash.com/photo-1761370981036-a08246d32c7d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzR8MHwxfHNlYXJjaHwxfHxBZnJpY2FuJTIwd29tYW4lMjB1c2luZyUyMHNtYXJ0cGhvbmUlMjBsZWFybmluZ3xlbnwwfHx8fDE3NzMzMzk1OTR8MA&ixlib=rb-4.1.0&q=85";

export const LandingPage = () => {
  const navigate = useNavigate();
  const [language, setLanguage] = useState(() => localStorage.getItem("kodemamas_language") || "en");
  const copy = useMemo(() => getCopy(language), [language]);

  const updateLanguage = (value) => {
    localStorage.setItem("kodemamas_language", value);
    setLanguage(value);
    hydrateLanguagePack(value);
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl space-y-8 px-4 py-6" data-testid="landing-page">
      <section className="kodemamas-card overflow-hidden rounded-3xl border border-white/70 shadow-lg animate-slide-up" data-testid="landing-hero-section">
        <div className="relative aspect-[4/5] w-full sm:aspect-[16/10]">
          <img src={heroImage} alt="Woman joyfully learning on mobile phone" className="h-full w-full object-cover object-center" loading="lazy" data-testid="landing-hero-image" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/15 to-black/55" />
          <div className="absolute inset-x-0 bottom-0 space-y-3 p-5 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.2em]" data-testid="landing-logo">
              KodeMamas
            </p>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl" data-testid="landing-tagline">
              {copy.tagline}
            </h1>
            <p className="max-w-lg text-sm sm:text-base" data-testid="landing-mission-text">
              {copy.mission}
            </p>
          </div>
        </div>
      </section>

      <Card className="rounded-3xl border-none shadow-sm" data-testid="landing-cta-card">
        <CardContent className="space-y-4 p-5">
          <label htmlFor="landing-language-select" className="text-sm font-semibold text-foreground" data-testid="landing-language-label">
            {t(language, "landing.chooseLanguage")}
          </label>
          <select
            id="landing-language-select"
            value={language}
            onChange={(event) => updateLanguage(event.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm outline-none focus:border-primary"
            data-testid="landing-language-select"
          >
            {LANGUAGES.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
              onClick={() => navigate("/auth")}
              className="min-h-[48px] rounded-full bg-primary text-white hover:bg-primary/90"
              data-testid="landing-start-learning-button"
            >
              {copy.startLearning}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button
              onClick={() => navigate("/auth")}
              variant="outline"
              className="min-h-[48px] rounded-full border-primary text-primary hover:bg-primary/10"
              data-testid="landing-login-button"
            >
              {copy.login}
            </Button>
          </div>
        </CardContent>
      </Card>

      <section className="grid grid-cols-1 gap-4" data-testid="landing-feature-grid">
        <Card className="rounded-2xl border-none shadow-sm" data-testid="feature-gamified-learning-card">
          <CardContent className="flex items-start gap-3 p-4">
            <Trophy className="mt-1 h-5 w-5 text-accent-foreground" />
            <div>
              <h2 className="text-base font-bold">{t(language, "landing.feature1Title")}</h2>
              <p className="text-sm text-muted-foreground" data-testid="feature-gamified-learning-text">
                {t(language, "landing.feature1Text")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-none shadow-sm" data-testid="feature-low-data-card">
          <CardContent className="flex items-start gap-3 p-4">
            <Wifi className="mt-1 h-5 w-5 text-secondary" />
            <div>
              <h2 className="text-base font-bold">{t(language, "landing.feature2Title")}</h2>
              <p className="text-sm text-muted-foreground" data-testid="feature-low-data-text">
                {t(language, "landing.feature2Text")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-none shadow-sm" data-testid="feature-community-card">
          <CardContent className="flex items-start gap-3 p-4">
            <HeartHandshake className="mt-1 h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-bold">{t(language, "landing.feature3Title")}</h2>
              <p className="text-sm text-muted-foreground" data-testid="feature-community-text">
                {t(language, "landing.feature3Text")}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
};
