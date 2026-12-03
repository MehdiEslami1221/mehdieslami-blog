import { coverImage } from "@/lib/cover-image.mjs";
import type { Post } from "@/lib/content";

export function CoverImage({
  cover,
  variant,
  loading = "eager",
}: {
  cover: NonNullable<Post["cover"]>;
  variant: "card" | "featured" | "article";
  loading?: "eager" | "lazy";
}) {
  const assetPath = new URL(cover.url).pathname;
  // Sanity cannot transform every uploaded format (e.g. SVG).
  const image = /\.(?:avif|gif|jpe?g|pjpeg|png|tiff?|webp)$/i.test(assetPath)
    ? coverImage(cover, variant)
    : undefined;
  return (
    <picture>
      {image && (
        <source type="image/webp" srcSet={image.webp} sizes={image.sizes} />
      )}
      <img
        src={image?.fallback ?? cover.url}
        srcSet={image?.jpeg}
        sizes={image?.sizes}
        width={cover.width}
        height={cover.height}
        alt={cover.alt}
        loading={loading}
        decoding="async"
      />
    </picture>
  );
}
