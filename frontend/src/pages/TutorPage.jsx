import { useEffect, useState } from "react";
import { SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { t } from "@/lib/i18n";

const avatarImage =
  "https://images.unsplash.com/photo-1676293038938-e9b489e47587?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwxfHxmcmllbmRseSUyMDNkJTIwaWxsdXN0cmF0aW9uJTIwYmxhY2slMjB3b21hbiUyMHRlYWNoZXIlMjBhdmF0YXJ8ZW58MHx8fHwxNzczMzM5NjIyfDA&ixlib=rb-4.1.0&q=85";

export const TutorPage = ({ user, onLogout, onLanguageChange }) => {
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [tutorMode, setTutorMode] = useState("llm");

  const suggestions = [
    t(lang, "tutor.suggestion1"),
    t(lang, "tutor.suggestion2"),
    t(lang, "tutor.suggestion3"),
  ];

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await api.get("/tutor/history");
        if (response.data?.length) {
          setMessages(response.data.map((item) => ({ role: item.role, text: item.text })));
        } else {
          setMessages([{ role: "assistant", text: t(lang, "tutor.intro") }]);
        }
      } catch {
        setMessages([{ role: "assistant", text: t(lang, "tutor.intro") }]);
      }
    };
    loadHistory();
  }, [lang]);

  const sendMessage = async (rawText) => {
    const text = rawText.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const response = await api.post("/tutor/chat", {
        message: text,
        language: user?.language || "en",
      });
      setTutorMode(response.data.mode || "fallback");
      setMessages((prev) => [...prev, { role: "assistant", text: response.data.answer }]);
    } catch (error) {
      toast.error(t(lang, "tutor.error"));
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileShell title={t(lang, "tutor.title")} subtitle={t(lang, "tutor.subtitle")} user={user} onLogout={onLogout} onLanguageChange={onLanguageChange}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="tutor-header-card">
        <CardContent className="flex items-center gap-3 p-4">
          <img src={avatarImage} alt="Friendly MamaAI Tutor Avatar" className="h-14 w-14 rounded-full object-cover" loading="lazy" data-testid="tutor-avatar-image" />
          <div>
            <h2 className="text-lg font-bold">MamaAI</h2>
            <p className="text-sm text-muted-foreground" data-testid="tutor-header-description">
              {t(lang, "tutor.header")}
            </p>
          </div>
          <span
            className={`ml-auto rounded-full px-2 py-1 text-xs font-semibold ${
              tutorMode === "llm" ? "bg-secondary/15 text-secondary" : "bg-accent/35 text-accent-foreground"
            }`}
            data-testid="tutor-mode-badge"
          >
            {tutorMode === "llm" ? t(lang, "tutor.modeLlm") : t(lang, "tutor.modeFallback")}
          </span>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="tutor-chat-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "tutor.chat")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2" data-testid="tutor-suggestion-list">
            {suggestions.map((suggestion) => (
              <Button
                key={suggestion}
                type="button"
                variant="outline"
                className="min-h-[40px] rounded-full text-xs"
                onClick={() => sendMessage(suggestion)}
                data-testid={`tutor-suggestion-${suggestion.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              >
                {suggestion}
              </Button>
            ))}
          </div>

          <div className="space-y-2" data-testid="tutor-messages-list">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`rounded-2xl px-3 py-2 text-sm ${
                  message.role === "assistant" ? "bg-muted/50" : "bg-primary text-white"
                }`}
                data-testid={`tutor-message-${index}`}
              >
                {message.text}
              </div>
            ))}
            {loading ? (
              <p className="text-sm text-muted-foreground" data-testid="tutor-loading-message">
                {t(lang, "tutor.typing")}
              </p>
            ) : null}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage(input);
            }}
            className="flex gap-2"
            data-testid="tutor-input-form"
          >
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t(lang, "tutor.placeholder")}
              className="min-h-[44px] rounded-xl bg-stone-50"
              data-testid="tutor-input-field"
            />
            <Button type="submit" disabled={loading} className="min-h-[44px] rounded-full px-4" data-testid="tutor-send-button">
              <SendHorizontal className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </MobileShell>
  );
};
