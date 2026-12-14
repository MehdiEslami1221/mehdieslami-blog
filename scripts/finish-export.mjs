import { archivePath, pageNumbers, bounds } from "../web/lib/pagination.mjs";
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { rss, postPath, escapeXML } from "./content-core.mjs";
import { postListing } from "../web/lib/post-list.mjs";
for (const path of ["web/out/posts/_empty", "web/out/en/posts/_empty"])
  await rm(path, { recursive: true, force: true });
const { posts } = JSON.parse(
  await readFile("web/lib/generated/content.json", "utf8"),
);
const base = (
  process.env.BLOG_SITE_URL || "https://blog.mehdieslami.ir"
).replace(/\/$/, "");
const url = new URL(base);
if (!["https:", "http:"].includes(url.protocol))
  throw new Error("Invalid site URL.");
for (const lang of ["fa", "en"]) {
  const dir = lang === "en" ? "web/out/en" : "web/out";
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/feed.xml`, rss(posts, base, lang));
}
// A successful framework build can still emit a not-found shell for a bad route.
// Check the exported article itself before allowing deployment.
for (const post of posts) {
  const path = `${post.language === "en" ? "en/" : ""}posts/${post.slug}/index.html`;
  const html = await readFile(`web/out/${path}`, "utf8");
  const schemas = [
    ...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs),
  ].map((match) => JSON.parse(match[1]));
  if (
    !schemas.some(
      (schema) =>
        schema["@type"] === "BlogPosting" && schema.headline === post.title,
    )
  )
    throw new Error(`Article was not exported correctly: ${path}`);
}
// Fail before deployment if an archive page or its on-demand search data is missing.
for (const lang of ["fa", "en"]) {
  const list = postListing(posts, lang);
  const index = JSON.parse(await readFile("web/out/archive-" + lang + ".json", "utf8"));
  if (index.length !== list.length || index.some((card, i) => "body" in card || card._id !== list[i]._id))
    throw new Error("Invalid search index: " + lang);
  await rm("web/out" + archivePath(lang, 1) + "page/_empty", { recursive: true, force: true });
  for (const page of [1, ...pageNumbers(list.length)]) {
    const path = archivePath(lang, page);
    const html = await readFile("web/out" + path + "index.html", "utf8");
    const [start, end] = bounds(page);
    if ((html.match(/<a\b[^>]*class="post-card\b/g) ?? []).length !== list.slice(start, end).length)
      throw new Error("Incorrect journal card count: " + path);
  }
}
const urls = [
  ...["fa", "en"].flatMap(lang =>
    [1, ...pageNumbers(postListing(posts, lang).length)].map(page => ({
      path: archivePath(lang, page),
    }))
  ),
  ...posts.map((p) => ({
    path: postPath(p),
    lastmod: p._updatedAt || p.publishedAt,
  })),
];
await writeFile(
  "web/out/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${escapeXML(base + u.path)}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ""}</url>`).join("")}</urlset>`,
);
await writeFile(
  "web/out/robots.txt",
  `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`,
);
await writeFile("web/out/.nojekyll", "");
// Small public snapshot for the portfolio; no CMS credentials or article bodies.
const latest = {};
for (const lang of ["fa", "en"]) {
  latest[lang] = postListing(posts, lang)
    .slice(0, 4)
    .map((post) => ({
      id: post._id,
      title: post.title,
      excerpt: post.excerpt,
      language: post.language,
      url: base + postPath(post),
      publishedAt: post.publishedAt,
      readingMinutes: post.readingMinutes,
      category: post.category,
      image: post.cover && {
        url: post.cover.url,
        alt: post.cover.alt,
        caption: post.cover.caption,
      },
    }));
}
await writeFile(
  "web/out/latest-posts.json",
  JSON.stringify({ version: 1, posts: latest }) + "\n",
);
// A CNAME is emitted only after the owner configures a custom domain.
if (process.env.BLOG_CUSTOM_DOMAIN)
  await writeFile(
    "web/out/CNAME",
    process.env.BLOG_CUSTOM_DOMAIN.trim() + "\n",
  );
console.log(
  `Static export ready at ${base}, with ${posts.length} article routes.`,
);
