import data from "./generated/content.json";
import { postListing } from "./post-list.mjs";
export type Lang = "fa" | "en";
export type Block = {
  _key?: string;
  _type: string;
  style?: string;
  listItem?: string;
  children?: { _type: string; text?: string; marks?: string[] }[];
  markDefs?: { _key: string; _type: string; href?: string }[];
  asset?: { url?: string };
  alt?: string;
  caption?: string;
  code?: string;
  language?: string;
  filename?: string;
};
export type Post = {
  _id: string;
  title: string;
  slug: string;
  language: Lang;
  excerpt: string;
  publishedAt: string;
  _updatedAt?: string;
  featured?: boolean;
  tags: string[];
  seoTitle?: string;
  seoDescription?: string;
  translation?: { language: Lang; slug: string };
  category?: { slug: string; titleFa: string; titleEn: string };
  cover?: { url: string; alt: string; caption?: string; width?: number; height?: number };
  body: Block[];
  readingMinutes: number;
};
export const posts = data.posts as Post[];
export const siteURL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://blog.mehdieslami.ir"
).replace(/\/$/, "");
export * from "./card";
export const byLanguage = (lang: Lang) =>
  posts.filter((p) => p.language === lang);
export const listedPosts = (lang: Lang) => postListing(posts, lang);
export const safeLink = (value?: string) => {
  try {
    const u = new URL(value || "");
    return ["https:", "http:", "mailto:"].includes(u.protocol)
      ? u.href
      : undefined;
  } catch {
    return undefined;
  }
};

// Next's export pipeline may supply a percent-encoded Unicode route segment.
export function postBySlug(lang: Lang, segment: string) {
  let slug = segment;
  try {
    slug = decodeURIComponent(segment);
  } catch {
    return undefined;
  }
  return byLanguage(lang).find((post) => post.slug === slug);
}
