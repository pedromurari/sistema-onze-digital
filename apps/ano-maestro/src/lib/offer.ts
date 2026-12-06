import { personalMonths } from "./numerology";

export type Tier = "e" | "c" | "p";

export type TierInfo = {
  key: Tier;
  name: string;
  price: number;
  tag?: string;
  pitch: string;
  items: string[];
  cta: string;
  /** Digistore checkout URL for this plan (env), falls back to the single front URL. */
  checkout?: string;
};

const FRONT = process.env.NEXT_PUBLIC_CHECKOUT_URL_ES;

export const TIERS: TierInfo[] = [
  {
    key: "e",
    name: "Esencial",
    price: 9,
    pitch: "Para saber qué te pide tu 2027.",
    items: ["Tu Año Personal 2027 explicado a fondo: deja de ir a ciegas", "Qué te trae en amor, trabajo y dinero, y mundo interior", "Tu gran reto del año y 3 consejos para superarlo", "Tu afirmación 2027 para empezar cada día"],
    cta: "Quiero mi Esencial",
    checkout: process.env.NEXT_PUBLIC_CHECKOUT_ES_E || FRONT,
  },
  {
    key: "c",
    name: "Completo",
    price: 19,
    tag: "Más elegido",
    pitch: "Para planificar tu 2027, no solo leerlo.",
    items: [
      "Todo lo del Esencial",
      "Panel interactivo mes a mes: abres el mes y sabes en qué centrarte",
      "Tus metas de cada mes alineadas con tu número: menos fuerza de voluntad, más timing",
      "Tus 11 Días de Oro: las fechas para empezar, firmar o pedir",
      "Bonus: tu Mapa de las 7 Esferas (alma, talento, destino…)",
    ],
    cta: "Quiero el Completo",
    checkout: process.env.NEXT_PUBLIC_CHECKOUT_ES_C || FRONT,
  },
  {
    key: "p",
    name: "Premium",
    price: 37,
    pitch: "Para ti y para los tuyos.",
    items: [
      "Todo lo del Completo",
      "Compatibilidad 2027 sin límite: cómo encaja tu año con el de tu pareja, tu familia o tu socio",
      "Tu ciclo de 9 años (2026–2034): de dónde vienes y hacia dónde vas",
    ],
    cta: "Quiero el Premium",
    checkout: process.env.NEXT_PUBLIC_CHECKOUT_ES_P || FRONT,
  },
];

export const GUARANTEE_DAYS = 30;

/** Digistore payment plan IDs of product 784418 → tier (the thank-you URL carries payplan_id). */
export const PLAN_TIER: Record<string, Tier> = { "1595407": "e", "1594397": "c", "1594395": "p" };
export const tierOf = (v: string | null | undefined, payplan?: string | null): Tier =>
  (payplan && PLAN_TIER[payplan]) || (v === "e" || v === "p" ? v : "c");
export const has = (t: Tier, need: Tier) => ["e", "c", "p"].indexOf(t) >= ["e", "c", "p"].indexOf(need);

/** Best month of 2027: first month whose personal month is 8 (harvest), else 1 (start), else 3 (expansion). */
export function bestMonth(birth: { day: number; month: number }) {
  const ms = personalMonths(birth);
  for (const want of [8, 1, 3]) {
    const i = ms.indexOf(want);
    if (i >= 0) return { index: i, number: want };
  }
  return { index: 0, number: ms[0] };
}
