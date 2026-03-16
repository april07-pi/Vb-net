import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { t } from "@/lib/i18n";

export const CommunityPage = ({ user, onLogout, onLanguageChange }) => {
  const [posts, setPosts] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [postCategory, setPostCategory] = useState("general");
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [posting, setPosting] = useState(false);
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";

  const categories = ["all", "general", "question", "project", "help"];

  const loadPosts = async (categoryValue = activeCategory, searchValue = search) => {
    try {
      const response = await api.get("/community/posts", {
        params: {
          category: categoryValue,
          search: searchValue,
        },
      });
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
      await api.post("/community/posts", { title, content, category: postCategory });
      setTitle("");
      setContent("");
      setPostCategory("general");
      toast.success(t(lang, "community.success"));
      loadPosts();
    } catch {
      toast.error(t(lang, "community.errorCreate"));
    } finally {
      setPosting(false);
    }
  };

  return (
    <MobileShell title={t(lang, "community.title")} subtitle={t(lang, "community.subtitle")} user={user} onLogout={onLogout} onLanguageChange={onLanguageChange}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="community-create-post-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "community.create")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap gap-2" data-testid="community-filter-chip-list">
            {categories.map((categoryItem) => (
              <button
                key={categoryItem}
                type="button"
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  activeCategory === categoryItem ? "bg-primary text-white" : "bg-muted text-foreground"
                }`}
                onClick={() => {
                  setActiveCategory(categoryItem);
                  loadPosts(categoryItem, search);
                }}
                data-testid={`community-filter-${categoryItem}`}
              >
                {categoryItem}
              </button>
            ))}
          </div>

          <div className="mb-3 flex gap-2" data-testid="community-search-row">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t(lang, "community.search")}
              className="min-h-[44px] rounded-xl bg-stone-50"
              data-testid="community-search-input"
            />
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px] rounded-full"
              onClick={() => loadPosts(activeCategory, search)}
              data-testid="community-search-button"
            >
              {t(lang, "community.searchButton")}
            </Button>
          </div>

          <form onSubmit={createPost} className="space-y-3" data-testid="community-create-post-form">
            <select
              value={postCategory}
              onChange={(event) => setPostCategory(event.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              data-testid="community-post-category-select"
            >
              {categories.filter((item) => item !== "all").map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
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
                <span className="inline-flex rounded-full bg-accent/40 px-2 py-1 text-[11px] font-semibold" data-testid={`community-post-category-${post.id}`}>
                  {post.category}
                </span>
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
