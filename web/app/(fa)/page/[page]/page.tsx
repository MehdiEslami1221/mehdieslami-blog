import { notFound } from "next/navigation";
import { Home } from "@/components/home";
import { metadataFor } from "@/components/shell";
import { listedPosts, siteURL, number } from "@/lib/content";
import { archiveParams } from "@/lib/archive";
import { archivePath, pageCount } from "@/lib/pagination.mjs";

const lang = "fa";
type Props = { params: Promise<{ page: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => archiveParams(lang);

export async function generateMetadata({ params }: Props) {
  const page = Number((await params).page);
  if (!page) return {};
  const url = siteURL + archivePath(lang, page);
  const title = `آرشیو نوشته‌ها، صفحهٔ ${number(page, lang)}`;
  return {
    title,
    alternates: { canonical: url, languages: {
      "fa-IR": siteURL + archivePath("fa", page),
      en: siteURL + archivePath("en", page),
    } },
    openGraph: { ...metadataFor(lang).openGraph, title, url },
  };
}

export default async function Page({ params }: Props) {
  const page = Number((await params).page);
  if (!Number.isInteger(page) || page < 2 || page > pageCount(listedPosts(lang).length)) notFound();
  return <Home lang={lang} page={page} />;
}
