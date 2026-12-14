import type { Lang, Post } from "./content";

export type Card = Pick<Post, "_id" | "slug" | "language" | "title" | "excerpt" |
  "tags" | "publishedAt" | "category" | "cover" | "readingMinutes">;

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const asset = (path: string) => `${basePath}${path}`;
export const homePath = (lang: Lang) => (lang === "en" ? "/en/" : "/");
export const portfolioURL = (lang: Lang) =>
  lang === "fa" ? "https://mehdieslami.ir/fa/" : "https://mehdieslami.ir/";
export const articlePath = (post: Pick<Post, "language" | "slug">) =>
  `${post.language === "en" ? "/en" : ""}/posts/${encodeURIComponent(post.slug)}/`;
export const dateLabel = (date: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
export const number = (value: number, lang: Lang) =>
  new Intl.NumberFormat(lang).format(value);
export const categoryLabel = (post: Pick<Post, "category">, lang: Lang) =>
  post.category
    ? lang === "fa"
      ? post.category.titleFa
      : post.category.titleEn
    : lang === "fa"
      ? "یادداشت"
      : "Notes";
