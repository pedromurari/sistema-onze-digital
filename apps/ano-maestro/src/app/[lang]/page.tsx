import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Funnel, { type Teaser } from "@/components/Funnel";
import { COPY, LANGS, type Lang } from "@/lib/copy";
import { readingFor } from "@/lib/content";

export const generateStaticParams = () => [{ lang: "es" }];
export const dynamicParams = false;

const isLang = (l: string): l is Lang => (LANGS as string[]).includes(l);

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return { title: COPY[lang].meta.title, description: COPY[lang].meta.description };
}

// First two sentences of the year summary: enough to hook, the rest stays in the paid Map.
const firstSentences = (text: string, n = 2) => (text.match(/[^.!?]+[.!?]+/g) ?? [text]).slice(0, n).join("").trim();

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const r = readingFor(lang);

  const teaser: Teaser = {
    universal: r.universal,
    years: Object.fromEntries(
      Object.entries(r.years).map(([k, y]) => [k, { name: y.name, keyword: y.keyword, teaser: firstSentences(y.summary) }]),
    ),
    months: Object.fromEntries(
      Object.entries(r.months).map(([k, m]) => [k, { name: m.name, keyword: m.keyword, text: m.text }]),
    ),
  };

  const checkoutUrl = lang === "es" ? process.env.NEXT_PUBLIC_CHECKOUT_URL_ES : process.env.NEXT_PUBLIC_CHECKOUT_URL_EN;

  return (
    <div lang={lang}>
      <Funnel lang={lang} teaser={teaser} checkoutUrl={checkoutUrl} />
    </div>
  );
}
