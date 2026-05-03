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
  const [busyPostId, setBusyPostId] = useState("");
  const [moderationMode, setModerationMode] = useState(false);
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";
  const isModerator = (user?.xp || 0) >= 250;

  const categories = ["all", "general", "question", "project", "help"];
  const categoryLabel = (value) => t(lang, `community.category.${value}`);

  const loadPosts = async (categoryValue = activeCategory, searchValue = search) => {
    try {
      const endpoint = moderationMode && isModerator ? "/community/moderation/posts" : "/community/posts";
      const response = await api.get(endpoint, {
        params: {
          category: categoryValue,
          search: searchValue,
          status_filter: moderationMode && isModerator ? "all" : undefined,
        },
      });
      setPosts(response.data);
    } catch {
      toast.error(t(lang, "community.errorLoad"));
    }
  };

  useEffect(() => {
    loadPosts();
  }, [lang, moderationMode]);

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

  const reportPost = async (postId) => {
    const reason = window.prompt(t(lang, "community.reportPrompt"), "abuse") || "community-guidelines";
    if (!reason.trim()) return;

    setBusyPostId(postId);
    try {
      await api.post(`/community/posts/${postId}/report`, { reason });
      toast.success(t(lang, "community.reportSuccess"));
      await loadPosts(activeCategory, search);
    } catch {
      toast.error(t(lang, "community.reportFailure"));
    } finally {
      setBusyPostId("");
    }
  };

  const moderatePost = async (postId, action) => {
    setBusyPostId(postId);
    try {
      await api.post(`/community/posts/${postId}/moderate`, {
        action,
        note: `Action by ${user?.name || "moderator"}`,
      });
      toast.success(t(lang, "community.moderationSuccess"));
      await loadPosts(activeCategory, search);
    } catch {
      toast.error(t(lang, "community.moderationFailure"));
    } finally {
      setBusyPostId("");
    }
  };

  return (
    <MobileShell title={t(lang, "community.title")} subtitle={t(lang, "community.subtitle")} user={user} onLogout={onLogout} onLanguageChange={onLanguageChange}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="community-create-post-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "community.create")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isModerator ? (
            <div className="mb-3" data-testid="community-moderation-toggle-wrap">
              <Button
                type="button"
                variant="outline"
                className="min-h-[40px] rounded-full"
                onClick={() => setModerationMode((prev) => !prev)}
                data-testid="community-moderation-toggle"
              >
                {moderationMode ? t(lang, "community.moderationOff") : t(lang, "community.moderationOn")}
              </Button>
            </div>
          ) : null}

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
                {categoryLabel(categoryItem)}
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
                  {categoryLabel(item)}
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
                  {categoryLabel(post.category || "general")}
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
                <p className="mt-1 text-[11px] text-muted-foreground" data-testid={`community-post-reports-${post.id}`}>
                  {t(lang, "community.reportCount", { count: post.report_count || 0 })}
                </p>

                {post.status !== "visible" ? (
                  <p className="mt-1 rounded-lg bg-yellow-100 px-2 py-1 text-[11px] font-semibold text-yellow-800" data-testid={`community-post-hidden-${post.id}`}>
                    {t(lang, "community.postHidden")}
                  </p>
                ) : null}

                <div className="mt-2 flex flex-wrap gap-2" data-testid={`community-post-actions-${post.id}`}>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyPostId === post.id || post.user_id === user?.id}
                    onClick={() => reportPost(post.id)}
                    data-testid={`community-report-button-${post.id}`}
                  >
                    {busyPostId === post.id ? t(lang, "community.loadingAction") : t(lang, "community.report")}
                  </Button>

                  {isModerator ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => moderatePost(post.id, "restore")}
                        disabled={busyPostId === post.id}
                        data-testid={`community-moderate-restore-${post.id}`}
                      >
                        {t(lang, "community.moderateRestore")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => moderatePost(post.id, "hide")}
                        disabled={busyPostId === post.id}
                        data-testid={`community-moderate-hide-${post.id}`}
                      >
                        {t(lang, "community.moderateHide")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => moderatePost(post.id, "remove")}
                        disabled={busyPostId === post.id}
                        data-testid={`community-moderate-remove-${post.id}`}
                      >
                        {t(lang, "community.moderateRemove")}
                      </Button>
                    </>
                  ) : null}
                </div>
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
