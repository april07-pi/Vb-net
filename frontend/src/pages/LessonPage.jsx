import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { CheckCircle2, WifiOff } from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { addOfflineCompletion, getCoursePack } from "@/lib/offline";
import { t } from "@/lib/i18n";

export const LessonPage = ({ user, onLogout, onLanguageChange }) => {
  const navigate = useNavigate();
  const { courseId, lessonId } = useParams();
  const [lesson, setLesson] = useState(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    const loadLesson = async () => {
      if (navigator.onLine) {
        try {
          const response = await api.get(`/lessons/${courseId}/${lessonId}`, { params: { language: lang } });
          setLesson(response.data);
          return;
        } catch {
          // fallback to offline pack
        }
      }

      const pack = getCoursePack(courseId, lang) || getCoursePack(courseId, "en");
      const offlineLesson = pack?.lessons?.find((item) => item.id === lessonId);
      if (offlineLesson) {
        setLesson(offlineLesson);
      } else {
        toast.error(t(lang, "lesson.offlineNotAvailable"));
      }
    };
    loadLesson();
  }, [courseId, lessonId, lang]);

  const checkExercise = () => {
    if (!lesson?.solution_keywords?.length) {
      setFeedback(t(lang, "lesson.feedbackContinue"));
      return;
    }
    const lower = answer.toLowerCase();
    const matched = lesson.solution_keywords.some((keyword) => lower.includes(keyword.toLowerCase()));
    setFeedback(matched ? t(lang, "lesson.feedbackGood") : t(lang, "lesson.feedbackTry"));
  };

  const completeLesson = async () => {
    const payload = { course_id: courseId, lesson_id: lessonId, answer };
    if (!navigator.onLine) {
      addOfflineCompletion(payload);
      toast.success(t(lang, "lesson.savedOffline"));
      navigate("/offline");
      return;
    }

    try {
      const response = await api.post("/lessons/complete", payload);
      toast.success(response.data.message);
      navigate("/courses");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Unable to complete lesson.");
    }
  };

  if (!lesson) {
    return (
      <MobileShell title="Lesson" subtitle={t(lang, "lesson.loading")} user={user} onLogout={onLogout} onLanguageChange={onLanguageChange}>
        <Card className="rounded-2xl border-none shadow-sm" data-testid="lesson-loading-card">
          <CardContent className="p-4 text-sm text-muted-foreground">{t(lang, "lesson.loading")}</CardContent>
        </Card>
      </MobileShell>
    );
  }

  return (
    <MobileShell title={lesson.title} subtitle={t(lang, "lesson.subtitle")} user={user} onLogout={onLogout} onLanguageChange={onLanguageChange}>
      {isOffline ? (
        <Card className="rounded-2xl border-none bg-secondary/10 shadow-sm" data-testid="lesson-offline-banner">
          <CardContent className="flex items-center gap-2 p-3 text-sm text-secondary">
            <WifiOff className="h-4 w-4" />
            {t(lang, "lesson.offline")}
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-2xl border-none shadow-sm" data-testid="lesson-explanation-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "lesson.explanation")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-foreground" data-testid="lesson-explanation-text">
            {lesson.explanation}
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="lesson-code-example-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "lesson.codeExample")}</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="overflow-auto rounded-xl bg-[#264653] p-4 text-xs text-white" data-testid="lesson-code-example-text">
            <code>{lesson.code_example}</code>
          </pre>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="lesson-exercise-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "lesson.exercise")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground" data-testid="lesson-exercise-prompt">
            {lesson.exercise_prompt}
          </p>
          <Textarea
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            className="min-h-[140px] rounded-xl bg-stone-50"
            placeholder={t(lang, "lesson.answerPlaceholder")}
            data-testid="lesson-exercise-input"
          />
          {feedback ? (
            <p className="rounded-xl bg-accent/30 px-3 py-2 text-sm text-foreground" data-testid="lesson-feedback-message">
              {feedback}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button variant="outline" onClick={checkExercise} className="min-h-[44px] rounded-full" data-testid="lesson-check-answer-button">
              {t(lang, "lesson.check")}
            </Button>
            <Button onClick={completeLesson} className="min-h-[44px] rounded-full bg-primary text-white" data-testid="lesson-complete-button">
              <CheckCircle2 className="mr-2 h-4 w-4" />
              {t(lang, "lesson.complete")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </MobileShell>
  );
};
