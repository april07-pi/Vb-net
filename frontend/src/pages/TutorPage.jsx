import { useState } from "react";
import { SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";

const avatarImage =
  "https://images.unsplash.com/photo-1676293038938-e9b489e47587?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwxfHxmcmllbmRseSUyMDNkJTIwaWxsdXN0cmF0aW9uJTIwYmxhY2slMjB3b21hbiUyMHRlYWNoZXIlMjBhdmF0YXJ8ZW58MHx8fHwxNzczMzM5NjIyfDA&ixlib=rb-4.1.0&q=85";

const suggestions = ["What is coding?", "Explain HTML", "Help me fix my code"];

export const TutorPage = ({ user, onLogout }) => {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello Mama! I am MamaAI. I can explain coding in simple words and help fix beginner code.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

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
      setMessages((prev) => [...prev, { role: "assistant", text: response.data.answer }]);
    } catch (error) {
      toast.error("MamaAI is busy right now. Please try again.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileShell title="MamaAI Tutor" subtitle="Friendly beginner coding assistant" user={user} onLogout={onLogout}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="tutor-header-card">
        <CardContent className="flex items-center gap-3 p-4">
          <img src={avatarImage} alt="Friendly MamaAI Tutor Avatar" className="h-14 w-14 rounded-full object-cover" loading="lazy" data-testid="tutor-avatar-image" />
          <div>
            <h2 className="text-lg font-bold">MamaAI</h2>
            <p className="text-sm text-muted-foreground" data-testid="tutor-header-description">
              Ask questions in simple words. I explain step by step.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="tutor-chat-card">
        <CardHeader>
          <CardTitle className="text-lg">Chat</CardTitle>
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
                MamaAI is typing...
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
              placeholder="Type your coding question..."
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
