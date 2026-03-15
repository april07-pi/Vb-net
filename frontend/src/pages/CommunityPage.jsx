import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { t } from "@/lib/i18n";

export const CommunityPage = ({ user, onLogout }) => {
  const [posts, setPosts] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";

  const loadPosts = async () => {
    try {
      const response = await api.get("/community/posts");
      setPosts(response.data);
    } catch {
      toast.error(t(lang, "community.errorLoad"));
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const createPost = async (event) => {
    event.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error(t(lang, "community.validation"));
      return;
    }

    setPosting(true);
    try {
      await api.post("/community/posts", { title, content });
      setTitle("");
      setContent("");
      toast.success(t(lang, "community.success"));
      loadPosts();
    } catch {
      toast.error(t(lang, "community.errorCreate"));
    } finally {
      setPosting(false);
    }
  };

  return (
    <MobileShell title={t(lang, "community.title")} subtitle={t(lang, "community.subtitle")} user={user} onLogout={onLogout}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="community-create-post-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "community.create")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createPost} className="space-y-3" data-testid="community-create-post-form">
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t(lang, "community.inputTitle")}
              className="min-h-[44px] rounded-xl bg-stone-50"
              data-testid="community-post-title-input"
            />
            <Textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t(lang, "community.inputContent")}
              className="min-h-[120px] rounded-xl bg-stone-50"
              data-testid="community-post-content-input"
            />
            <Button type="submit" disabled={posting} className="min-h-[44px] w-full rounded-full bg-primary text-white" data-testid="community-submit-post-button">
              {posting ? t(lang, "community.posting") : t(lang, "community.post")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="community-post-feed-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "community.latest")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3" data-testid="community-post-list">
          {posts.length ? (
            posts.map((post) => (
              <article key={post.id} className="rounded-xl bg-muted/45 p-3" data-testid={`community-post-item-${post.id}`}>
                <h3 className="text-sm font-bold" data-testid={`community-post-title-${post.id}`}>
                  {post.title}
                </h3>
                <p className="mt-1 text-sm" data-testid={`community-post-content-${post.id}`}>
                  {post.content}
                </p>
                <p className="mt-2 text-xs text-muted-foreground" data-testid={`community-post-meta-${post.id}`}>
                  by {post.user_name} • {new Date(post.created_at).toLocaleString()}
                </p>
              </article>
            ))
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="community-empty-feed-text">
              {t(lang, "community.empty")}
            </p>
          )}
        </CardContent>
      </Card>
    </MobileShell>
  );
};
