const widths = {
  card: [320, 480, 640, 960],
  featured: [320, 480, 640, 960, 1280, 1600],
  article: [320, 480, 640, 960, 1280, 1600, 1920],
};
const sizes = {
  card: "(max-width: 600px) calc(100vw - 36px), (max-width: 850px) calc(50vw - 39px), (max-width: 1100px) calc(50vw - 179px), (max-width: 1336px) calc(50vw - 223px), 446px",
  featured: "(max-width: 600px) calc(100vw - 36px), (max-width: 850px) calc(50vw - 30px), (max-width: 1100px) calc(100vw - 340px), (max-width: 1336px) calc(50vw - 211px), 458px",
  article: "(max-width: 600px) calc(100vw - 36px), (max-width: 1100px) calc(100vw - 60px), (max-width: 1336px) calc(100vw - 96px), 1240px",
};

/**
 * Fixed formats prevent older clients from falling back to the original PNG.
 * Only the resolution changes: fit=max never crops the article cover.
 * @param {{url: string, width?: number}} cover
 * @param {keyof typeof widths} variant
 */
export function coverImage(cover, variant) {
  const allowed = widths[variant];
  const maxWidth = Math.min(cover.width || Infinity, allowed.at(-1));
  const sources = [...new Set(allowed.map((width) => Math.min(width, maxWidth)))];
  /** @param {"webp" | "jpg"} format @param {number} width */
  const url = (format, width) => {
    const target = new URL(cover.url);
    target.search = "";
    target.searchParams.set("w", String(width));
    target.searchParams.set("fit", "max");
    target.searchParams.set("fm", format);
    target.searchParams.set("q", format === "webp" ? "76" : "72");
    return target.href;
  };
  /** @param {"webp" | "jpg"} format */
  const srcSet = (format) =>
    sources.map((width) => `${url(format, width)} ${width}w`).join(", ");
  return {
    sizes: sizes[variant],
    webp: srcSet("webp"),
    jpeg: srcSet("jpg"),
    fallback: url("jpg", Math.min(640, maxWidth)),
  };
}
