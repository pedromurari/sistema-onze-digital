import type { Metadata } from "next";
import type { Teaser } from "@/components/Funnel";
import Landing from "@/components/Landing";
import { COPY } from "@/lib/copy";
import { readingFor } from "@/lib/content";

export const metadata: Metadata = { title: COPY.pt.meta.title, description: COPY.pt.meta.description };

// Primeiras duas frases do resumo do ano: o suficiente para fisgar, o resto fica no Mapa pago.
const firstSentences = (text: string, n = 2) => (text.match(/[^.!?]+[.!?]+/g) ?? [text]).slice(0, n).join("").trim();

export default function Page() {
  const r = readingFor("pt");

  const teaser: Teaser = {
    universal: r.universal,
    years: Object.fromEntries(
      Object.entries(r.years).map(([k, y]) => [k, { name: y.name, keyword: y.keyword, teaser: firstSentences(y.summary) }]),
    ),
    months: Object.fromEntries(
      Object.entries(r.months).map(([k, m]) => [k, { name: m.name, keyword: m.keyword, text: m.text, do: m.do[0], avoid: m.avoid[0] }]),
    ),
  };

  return <Landing teaser={teaser} />;
}
