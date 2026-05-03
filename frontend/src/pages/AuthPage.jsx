import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { LANGUAGES, hydrateLanguagePack, t } from "@/lib/i18n";

export const AuthPage = ({ onAuthSuccess }) => {
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(true);
  const [languages, setLanguages] = useState(LANGUAGES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    password: "",
    language: localStorage.getItem("kodemamas_language") || "en",
  });

  useEffect(() => {
    const fetchLanguages = async () => {
      try {
        const response = await api.get("/languages");
        setLanguages(response.data);
      } catch {
        setLanguages(LANGUAGES);
      }
    };
    fetchLanguages();
  }, []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === "language") {
      localStorage.setItem("kodemamas_language", value);
      hydrateLanguagePack(value);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";
      const payload = isSignup
        ? {
            name: form.name.trim(),
            phone: form.phone.trim(),
            password: form.password,
            language: form.language,
          }
        : {
            phone: form.phone.trim(),
            password: form.password,
          };

      let response = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await api.post(endpoint, payload);
          break;
        } catch (requestError) {
          const transient = !requestError.response
            || requestError.code === "ERR_NETWORK"
            || String(requestError.message || "").toLowerCase().includes("aborted");
          if (!transient || attempt === 1) {
            throw requestError;
          }
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      }

      if (!response) {
        throw new Error("Unable to authenticate. Please try again.");
      }

      onAuthSuccess(response.data);
      toast.success(response.data.message);
      navigate("/dashboard");
    } catch (requestError) {
      const apiMessage = requestError.response?.data?.detail;
      setError(apiMessage || t(form.language, "auth.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-8" data-testid="auth-page">
      <Card className="w-full rounded-3xl border-none shadow-lg" data-testid="auth-form-card">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-bold text-foreground" data-testid="auth-form-title">
            {isSignup ? t(form.language, "auth.signupTitle") : t(form.language, "auth.loginTitle")}
          </CardTitle>
          <p className="text-sm text-muted-foreground" data-testid="auth-form-subtitle">
            {t(form.language, "auth.subtitle")}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4" data-testid="auth-form">
            {isSignup ? (
              <div className="space-y-2">
                <label className="text-sm font-semibold" htmlFor="auth-name-input" data-testid="auth-name-label">
                  {t(form.language, "auth.fullName")}
                </label>
                <Input
                  id="auth-name-input"
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="Your name"
                  required
                  className="min-h-[44px] rounded-xl bg-stone-50"
                  data-testid="auth-name-input"
                />
              </div>
            ) : null}

            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="auth-phone-input" data-testid="auth-phone-label">
                {t(form.language, "auth.phone")}
              </label>
              <Input
                id="auth-phone-input"
                value={form.phone}
                onChange={(event) => updateField("phone", event.target.value)}
                placeholder="e.g. 0821234567"
                required
                className="min-h-[44px] rounded-xl bg-stone-50"
                data-testid="auth-phone-input"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="auth-password-input" data-testid="auth-password-label">
                {t(form.language, "auth.password")}
              </label>
              <Input
                id="auth-password-input"
                type="password"
                value={form.password}
                onChange={(event) => updateField("password", event.target.value)}
                placeholder="Choose a secure password"
                required
                className="min-h-[44px] rounded-xl bg-stone-50"
                data-testid="auth-password-input"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="auth-language-select" data-testid="auth-language-label">
                {t(form.language, "auth.preferredLanguage")}
              </label>
              <select
                id="auth-language-select"
                value={form.language}
                onChange={(event) => updateField("language", event.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                data-testid="auth-language-select"
              >
                {languages.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.label}
                  </option>
                ))}
              </select>
            </div>

            {error ? (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" data-testid="auth-error-message">
                {error || t(form.language, "auth.error")}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={loading}
              className="min-h-[48px] w-full rounded-full bg-primary text-white hover:bg-primary/90"
              data-testid="auth-submit-button"
            >
              {loading ? t(form.language, "auth.wait") : isSignup ? t(form.language, "auth.signUp") : t(form.language, "auth.login")}
            </Button>

            <Button
              type="button"
              onClick={() => setIsSignup((prev) => !prev)}
              variant="ghost"
              className="min-h-[44px] w-full rounded-full"
              data-testid="auth-switch-mode-button"
            >
              {isSignup ? t(form.language, "auth.switchToLogin") : t(form.language, "auth.switchToSignup")}
            </Button>

            <p className="text-center text-xs text-muted-foreground" data-testid="auth-low-data-note">
              {t(form.language, "auth.lowData")}
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
