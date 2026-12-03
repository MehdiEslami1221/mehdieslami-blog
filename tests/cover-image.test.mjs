import test from "node:test";
import assert from "node:assert/strict";
import { coverImage } from "../web/lib/cover-image.mjs";

const cover = { url: "https://cdn.sanity.io/images/project/production/cover.png?auto=format", width: 1200 };
const candidates = (set) => set.split(", ").map((value) => {
  const [url, width] = value.split(" ");
  return [new URL(url), Number.parseInt(width, 10)];
});

test("Cover sources negotiate by viewport using explicit WebP and JPEG formats without cropping", () => {
  const article = coverImage(cover, "article");
  assert.ok(article.sizes.includes("100vw"));
  for (const [set, format] of [[article.webp, "webp"], [article.jpeg, "jpg"]]) {
    const items = candidates(set);
    assert.deepEqual(items.map(([, width]) => width), [320, 480, 640, 960, 1200]);
    for (const [url, width] of items) {
      assert.equal(url.searchParams.get("fm"), format);
      assert.equal(url.searchParams.get("w"), String(width));
      assert.equal(url.searchParams.get("fit"), "max");
      assert.equal(url.searchParams.get("h"), null);
      assert.equal(url.searchParams.get("auto"), null);
    }
  }
  assert.equal(new URL(article.fallback).searchParams.get("fm"), "jpg");
  assert.equal(new URL(article.fallback).searchParams.get("w"), "640");
  assert.equal(candidates(coverImage({ ...cover, width: 256 }, "card").webp).at(0)[1], 256);
  assert.equal(candidates(coverImage({ ...cover, width: undefined }, "card").webp).at(-1)[1], 960);
});
