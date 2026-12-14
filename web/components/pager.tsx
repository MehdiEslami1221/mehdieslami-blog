import Link from "next/link";
import type { Lang } from "@/lib/content";
import { number } from "@/lib/card";
import { archivePath, pageWindow } from "@/lib/pagination.mjs";
import { Icon } from "./icons";

export function Pager({ lang, current, pages, first, last, total, onSelect }: {
  lang: Lang;
  current: number;
  pages: number;
  first: number;
  last: number;
  total: number;
  onSelect?: (n: number) => void;
}) {
  if (pages < 2) return null;
  const fa = lang === "fa";
  const fmt = (n: number) => number(n, lang);
  const label = (n: number) => (fa ? "صفحهٔ " : "Page ") + fmt(n);
  function control(n: number, direction?: "prev" | "next") {
    const name = direction === "prev" ? (fa ? "صفحهٔ قبل" : "Previous page")
      : direction === "next" ? (fa ? "صفحهٔ بعد" : "Next page") : label(n);
    const props = { className: "pager-key " + (direction ?? "index"), "aria-label": name };
    const face = direction ? <Icon name="arrow" /> : fmt(n);
    if (n === current) return <span key={n} {...props} aria-current="page">{face}</span>;
    if (n < 1 || n > pages) return <button key={direction} type="button" {...props} disabled>{face}</button>;
    const key = direction ?? n;
    return onSelect ? (
      <button key={key} type="button" {...props} onClick={() => onSelect(n)}>{face}</button>
    ) : (
      <Link key={key} {...props} prefetch={false} rel={direction}
        href={archivePath(lang, n) + "#journal"}>{face}</Link>
    );
  }
  return (
    <nav className="pager" aria-label={fa ? "صفحه‌بندی نوشته‌ها" : "Journal pages"}>
      <div className="pager-meter" aria-hidden="true">
        <i style={{ width: (100 * current / pages) + "%" }} />
      </div>
      <div className="pager-info" aria-live="polite" aria-atomic="true">
        <strong>{label(current)} {fa ? "از" : "of"} {fmt(pages)}</strong>
        <span>{fa ? `نوشته‌های ${fmt(first)} تا ${fmt(last)} از ${fmt(total)}`
          : `Posts ${fmt(first)}–${fmt(last)} of ${fmt(total)}`}</span>
      </div>
      <div className="pager-keys">
        {control(current - 1, "prev")}
        {pageWindow(current, pages).map(n => control(n))}
        {control(current + 1, "next")}
      </div>
    </nav>
  );
}
