// The lead story spans both columns. Later pages use three complete rows.
export function pageCount(total, filtered = false) {
  return Math.max(1, Math.ceil((total + (filtered ? 0 : 1)) / 6));
}

export function bounds(page, filtered = false) {
  const offset = filtered ? 0 : 1;
  return [Math.max(0, (page - 1) * 6 - offset), page * 6 - offset];
}

export function archivePath(lang, page) {
  return (lang === "en" ? "/en/" : "/") + (page > 1 ? "page/" + page + "/" : "");
}

export function pageWindow(current, pages) {
  const size = Math.min(3, pages);
  const start = Math.max(1, Math.min(current - 1, pages - size + 1));
  return Array.from({ length: size }, (_, i) => start + i);
}

export function pageNumbers(total) {
  return Array.from({ length: pageCount(total) - 1 }, (_, i) => i + 2);
}
