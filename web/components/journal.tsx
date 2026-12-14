"use client";
import { useMemo, useState, useRef } from "react";
import Link from "next/link";
import {
  articlePath,
  dateLabel,
  number,
  categoryLabel,
  type Card,
  asset,
} from "@/lib/card";
import type { Lang } from "@/lib/content";
import { bounds, pageCount } from "@/lib/pagination.mjs";
import { Pager } from "./pager";
import { Icon } from "./icons";
import { CoverImage } from "./cover-image";
const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
export function Journal({ posts, lang, total, categories, page }: {
  posts: Card[];
  lang: Lang;
  total: number;
  categories: { slug: string; title: string }[];
  page: number;
}) {
  const fa = lang === "fa";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [filteredPage, setFilteredPage] = useState(1);
  const [archive, setArchive] = useState<Card[] | null>(null);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const toolbar = useRef<HTMLDivElement>(null);
  const term = normalize(query);
  const filtering = !!term || category !== "all";
  const current = filtering ? filteredPage : page;

  async function loadArchive() {
    if (archive || pending.current || total === posts.length) return;
    pending.current = true;
    setFailed(false);
    try {
      const response = await fetch(asset("/archive-" + lang + ".json"), { cache: "no-cache" });
      if (!response.ok) throw new Error();
      const cards = await response.json();
      if (!Array.isArray(cards)) throw new Error();
      setArchive(cards);
    } catch {
      setFailed(true);
    } finally {
      pending.current = false;
    }
  }

  function filter(text: string, slug: string) {
    setFilteredPage(1);
    setQuery(text);
    setCategory(slug);
    if (normalize(text) || slug !== "all") void loadArchive();
  }

  const waiting = filtering && !archive && total !== posts.length;
  const results = useMemo(() => {
    if (!filtering) return posts;
    return (archive ?? posts).filter(p =>
      (category === "all" || p.category?.slug === category) &&
      normalize([p.title, p.excerpt, ...p.tags, categoryLabel(p, lang)].join(" ")).includes(term)
    );
  }, [archive, posts, term, category, lang, filtering]);
  const count = filtering ? results.length : total;
  const [start, end] = bounds(current, filtering);
  const visible = filtering ? results.slice(start, end) : posts;
  const featured = current === 1 && !filtering;
  function changePage(next: number) {
    setFilteredPage(next);
    toolbar.current?.focus({ preventScroll: true });
    toolbar.current?.scrollIntoView({ block: "start" });
  }
  return (
    <>
      {!waiting && visible.some((post) => post.language !== lang) && (
        <p className="language-note">
          {fa
            ? "نوشته‌ها به زبان اصلی نمایش داده می‌شوند."
            : "Posts are shown in their original language."}
        </p>
      )}
      <div className="journal-toolbar" ref={toolbar} tabIndex={-1}>
        <label className="search-field">
          <Icon name="search" width="18" />
          <input
            type="search"
            value={query}
            onChange={(e) => filter(e.target.value, category)}
            placeholder={fa ? "جست‌وجو در نوشته‌ها…" : "Search the journal…"}
            aria-label={fa ? "جست‌وجو در نوشته‌ها" : "Search posts"}
            disabled={!posts.length}
          />
          {query && (
            <button
              type="button"
              onClick={() => filter("", category)}
              aria-label={fa ? "پاک‌کردن جست‌وجو" : "Clear search"}
            >
              <Icon name="close" width="16" />
            </button>
          )}
        </label>
        <span className="article-count" aria-live="polite">
          {waiting ? "…" : number(count, lang)} {fa ? "نوشته" : count === 1 ? "post" : "posts"}
        </span>
      </div>
      {categories.length > 0 && (
        <div
          className="category-filters"
          role="group"
          aria-label={fa ? "دسته‌بندی نوشته‌ها" : "Post categories"}
        >
          <button
            aria-pressed={category === "all"}
            onClick={() => filter(query, "all")}
          >
            {fa ? "همه" : "All writing"}
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              aria-pressed={category === c.slug}
              onClick={() => filter(query, c.slug)}
            >
              {c.title}
            </button>
          ))}
        </div>
      )}
      {waiting ? (
        <div className="archive-status" role="status">
          {failed ? (
            <button type="button" className="text-action" onClick={loadArchive}>
              {fa ? "آرشیو بارگیری نشد. تلاش دوباره" : "Archive unavailable. Retry"}
            </button>
          ) : fa ? "در حال جست‌وجو…" : "Searching…"}
        </div>
      ) : visible.length ? (
        <>
          <div className="posts-grid">
            {visible.map((post, i) => (
              <Link
                className={`post-card journal-lit-panel ${i === 0 && featured ? "featured-card" : ""}`}
                prefetch={false}
                href={articlePath(post)}
                key={post._id}
              >
                <span className="journal-reflection" aria-hidden="true" />
                {post.cover ? (
                  <div className="post-cover">
                    <CoverImage
                      cover={post.cover}
                      variant={i === 0 && featured ? "featured" : "card"}
                      loading={i ? "lazy" : "eager"}
                    />
                  </div>
                ) : (
                  <div className="post-cover code-cover" aria-hidden="true">
                    <span className="cover-category">
                      {post.category?.slug || "notes"}
                    </span>
                    <span className="cover-symbol">
                      {["{ }", "</>", "( )"][i % 3]}
                    </span>
                    <span className="cover-brand">ME / JOURNAL</span>
                  </div>
                )}
                <div className="post-info">
                  <div className="post-category">
                    <span>{categoryLabel(post, lang)}</span>
                    {post.language !== lang && (
                      <span
                        className="post-language"
                        lang={post.language}
                        dir={post.language === "fa" ? "rtl" : "ltr"}
                      >
                        {post.language === "fa" ? "فارسی" : "English"}
                      </span>
                    )}
                    {i === 0 && featured && (
                      <small>{fa ? "تازه‌ترین" : "LATEST NOTE"}</small>
                    )}
                  </div>
                  <h3
                    lang={post.language}
                    dir={post.language === "fa" ? "rtl" : "ltr"}
                  >
                    {post.title}
                  </h3>
                  <p
                    lang={post.language}
                    dir={post.language === "fa" ? "rtl" : "ltr"}
                  >
                    {post.excerpt}
                  </p>
                  <div className="post-meta">
                    <time dateTime={post.publishedAt}>
                      {dateLabel(post.publishedAt, lang)}
                    </time>
                    <i />
                    <span>
                      {number(post.readingMinutes, lang)}{" "}
                      {fa ? "دقیقه مطالعه" : "min read"}
                    </span>
                    <Icon name="arrow" width="18" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <Pager lang={lang} current={current} pages={pageCount(count, filtering)}
            first={start + 1} last={Math.min(end, count)} total={count}
            onSelect={filtering ? changePage : undefined} />
        </>
      ) : (
        <div className="empty-journal journal-lit-panel">
          <span className="journal-reflection" aria-hidden="true" />
          <div className="empty-icon">
            <Icon name="book" width="32" height="32" />
          </div>
          <span className="empty-index" dir="ltr">
            {"{ … }"}
          </span>
          <h3>
            {posts.length
              ? fa
                ? "نوشته‌ای پیدا نشد."
                : "No matching notes."
              : fa
                ? "اولین نوشته در راه است."
                : "The first note is on its way."}
          </h3>
          <p>
            {posts.length
              ? fa
                ? "عبارت دیگری را جست‌وجو کنید یا دسته‌بندی را تغییر دهید."
                : "Try another search or choose a different category."
              : fa
                ? "این دفتر تازه باز شده. به‌زودی یادداشت‌هایی از تجربه‌های برنامه‌نویسی را اینجا می‌خوانید."
                : "A new notebook, ready for the first page. Notes on software and the work behind it will appear here."}
          </p>
          {posts.length ? (
            <button
              className="text-action"
              onClick={() => {
                filter("", "all");
              }}
            >
              {fa ? "نمایش همهٔ نوشته‌ها" : "Show all writing"}
              <Icon name="arrow" width="16" />
            </button>
          ) : (
            <span className="empty-topics">
              {fa ? "وب · جاوا · اندروید" : "WEB · JAVA · ANDROID"}
            </span>
          )}
        </div>
      )}
    </>
  );
}
