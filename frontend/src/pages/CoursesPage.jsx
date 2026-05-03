import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, PlayCircle, Search } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import api from "@/lib/api";
import { saveCoursePack } from "@/lib/offline";
import { t } from "@/lib/i18n";

export const CoursesPage = ({ user, onLogout, onLanguageChange }) => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [search, setSearch] = useState("");
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";

  const loadData = async () => {
    try {
      const [courseResponse, profileResponse] = await Promise.all([
        api.get("/courses", { params: { language: lang } }),
        api.get("/profile"),
      ]);
      setCourses(courseResponse.data);
      setCompletedLessons(profileResponse.data.user.completed_lessons || []);
    } catch (error) {
      toast.error(t(lang, "courses.error"));
      console.error(error);
    }
  };

  useEffect(() => {
    loadData();
  }, [lang]);

  const courseProgress = (course) => {
    const total = course.lessons.length;
    const completed = course.lessons.filter((lesson) => completedLessons.includes(`${course.id}:${lesson.id}`)).length;
    return {
      completed,
      total,
      percent: total ? Math.round((completed / total) * 100) : 0,
    };
  };

  const downloadCourse = async (courseId) => {
    try {
      const response = await api.post(`/offline/download/${courseId}`, null, { params: { language: lang } });
      saveCoursePack(courseId, lang, response.data);
      toast.success(t(lang, "courses.downloadSuccess"));
    } catch (error) {
      toast.error(error.response?.data?.detail || "Download failed.");
    }
  };

  const filteredCourses = courses.filter((course) => {
    const lower = search.toLowerCase();
    return (
      course.title.toLowerCase().includes(lower)
      || course.description.toLowerCase().includes(lower)
      || course.lessons.some((lesson) => lesson.title.toLowerCase().includes(lower))
    );
  });

  const resumeTarget = filteredCourses
    .flatMap((course) => course.lessons.map((lesson) => ({ courseId: course.id, lessonId: lesson.id })))
    .find((item) => !completedLessons.includes(`${item.courseId}:${item.lessonId}`));

  return (
    <MobileShell title={t(lang, "courses.title")} subtitle={t(lang, "courses.subtitle")} user={user} onLogout={onLogout} onLanguageChange={onLanguageChange}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="courses-search-card">
        <CardContent className="space-y-3 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t(lang, "courses.search")}
              className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm"
              data-testid="courses-search-input"
            />
          </div>
          <Button
            disabled={!resumeTarget}
            className="min-h-[44px] w-full rounded-full bg-secondary text-white"
            onClick={() => resumeTarget && navigate(`/lesson/${resumeTarget.courseId}/${resumeTarget.lessonId}`)}
            data-testid="courses-resume-button"
          >
            {t(lang, "courses.resume")}
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-4" data-testid="courses-page-list">
        {filteredCourses.map((course) => {
          const progress = courseProgress(course);
          return (
            <Card key={course.id} className="rounded-2xl border-none shadow-sm" data-testid={`course-card-${course.id}`}>
              <CardHeader className="space-y-1 pb-3">
                <CardTitle className="text-xl" data-testid={`course-title-${course.id}`}>
                  {course.title}
                </CardTitle>
                <p className="text-sm text-muted-foreground" data-testid={`course-description-${course.id}`}>
                  {course.description}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2" data-testid={`course-progress-${course.id}`}>
                  <div className="flex items-center justify-between text-sm">
                    <span>{progress.completed}/{progress.total} {t(lang, "courses.lessonsComplete")}</span>
                    <span className="font-semibold text-primary" data-testid={`course-progress-percent-${course.id}`}>
                      {progress.percent}%
                    </span>
                  </div>
                  <Progress value={progress.percent} className="h-3" />
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button
                    className="min-h-[44px] rounded-full bg-primary text-white"
                    onClick={() => navigate(`/lesson/${course.id}/${course.lessons[0]?.id}`)}
                    data-testid={`course-start-button-${course.id}`}
                  >
                    <PlayCircle className="mr-2 h-4 w-4" />
                    {t(lang, "courses.start")}
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-[44px] rounded-full"
                    onClick={() => downloadCourse(course.id)}
                    data-testid={`course-download-button-${course.id}`}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {t(lang, "courses.download")}
                  </Button>
                </div>

                <div className="space-y-2" data-testid={`course-lesson-list-${course.id}`}>
                  {course.lessons.map((lesson) => {
                    const lessonKey = `${course.id}:${lesson.id}`;
                    const isCompleted = completedLessons.includes(lessonKey);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => navigate(`/lesson/${course.id}/${lesson.id}`)}
                        className="flex min-h-[44px] w-full items-center justify-between rounded-xl bg-muted/45 px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                        data-testid={`course-lesson-button-${course.id}-${lesson.id}`}
                      >
                        <span>{lesson.title}</span>
                        <span className={`text-xs font-semibold ${isCompleted ? "text-secondary" : "text-muted-foreground"}`} data-testid={`course-lesson-status-${course.id}-${lesson.id}`}>
                          {isCompleted ? t(lang, "courses.completed") : t(lang, "courses.pending")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </MobileShell>
  );
};
