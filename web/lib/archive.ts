import { listedPosts, type Post, type Lang, type Card } from "./content";
import { pageNumbers } from "./pagination.mjs";

export function cardFor(post: Post): Card {
  const { _id, slug, language, title, excerpt, tags, publishedAt, category, cover, readingMinutes } = post;
  return { _id, slug, language, title, excerpt, tags, publishedAt, category, cover, readingMinutes };
}

export function archiveParams(lang: Lang) {
  const pages = pageNumbers(listedPosts(lang).length);
  return pages.length ? pages.map(n => ({ page: String(n) })) : [{ page: "_empty" }];
}
