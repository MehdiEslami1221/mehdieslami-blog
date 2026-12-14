import test from "node:test";
import assert from "node:assert/strict";
import { bounds, pageCount, pageNumbers, archivePath, pageWindow } from "../web/lib/pagination.mjs";

test("the lead spans two slots only on the unfiltered first page", () => {
  assert.deepEqual(pageNumbers(0), []);
  assert.deepEqual(pageNumbers(5), []);
  assert.deepEqual(pageNumbers(6), [2]);
  assert.deepEqual(pageNumbers(11), [2]);
  assert.deepEqual(pageNumbers(12), [2, 3]);
  assert.equal(pageCount(6, true), 1);
  assert.equal(pageCount(7, true), 2);
});

test("every result appears exactly once and current page stays in the window", () => {
  for (const filtered of [false, true]) {
    for (let count = 0; count <= 200; count++) {
      const records = Array.from({ length: count }, (_, i) => i);
      const pages = pageCount(count, filtered);
      const shown = [];
      for (let p = 1; p <= pages; p++) {
        const window = pageWindow(p, pages);
        assert.ok(window.includes(p) && window.length <= 3 && window[0] >= 1 && window.at(-1) <= pages);
        shown.push(...records.slice(...bounds(p, filtered)));
      }
      assert.deepEqual(shown, records);
    }
  }
});

test("archive URLs preserve locale and work under project paths", () => {
  for (const prefix of ["", "/project"]) {
    assert.equal(prefix + archivePath("fa", 1), prefix + "/");
    assert.equal(prefix + archivePath("en", 1), prefix + "/en/");
    assert.equal(prefix + archivePath("fa", 2), prefix + "/page/2/");
    assert.equal(prefix + archivePath("en", 3), prefix + "/en/page/3/");
  }
});
