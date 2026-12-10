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
};

// 10/12/2026 (noite): oferta única de R$44 com tudo (decisão do Pedro). Os dois planos ao lado um do
// outro travavam a decisão e ninguém clicava. "c" (Calendário R$29) e "e" continuam existindo só para
// quem já comprou: TIERS_ALL serve para mostrar o nome do plano; TIERS é o que está à venda.
const CALENDARIO: TierInfo = {
  key: "c",
  name: "Calendário de Ouro",
  price: 29,
  pitch: "Para quem quer clareza e timing.",
  items: [
    "Seu Ano Pessoal 2027 explicado de verdade: amor, trabalho, dinheiro e o grande desafio",
    "Painel mês a mês: você abre o mês e sabe onde colocar energia",
    "Metas alinhadas ao seu número (menos força de vontade, mais timing)",
    "Seus 11 Dias de Ouro: as datas pra agir",
  ],
  cta: "Quero o Calendário de Ouro",
};
const COMPLETO: TierInfo = {
  key: "p",
  name: "Mapa 2027 Completo",
  price: 44,
  tag: "Tudo num painel só seu",
  pitch: "O seu 2027 inteiro num painel só seu.",
  items: [
    "Seu Ano Pessoal 2027 explicado de verdade: amor, trabalho, dinheiro e o grande desafio",
    "Painel mês a mês: você abre o mês e sabe onde colocar energia e onde não forçar",
    "Seus 11 Dias de Ouro: as datas pra agir",
    "Metas alinhadas ao seu número (menos força de vontade, mais timing)",
    "Mapa das 7 Esferas completo (alma, talento, destino…), que sozinho custa R$ 47",
    "Compatibilidade 2027 sem limite: o seu ano com o do seu par, família ou sócio",
    "Seu ciclo de 9 anos (2026–2034): de onde você vem e pra onde está indo",
  ],
  cta: "Quero o meu Mapa 2027",
};
export const TIERS_ALL: TierInfo[] = [CALENDARIO, COMPLETO];
export const TIERS: TierInfo[] = [COMPLETO];

export const GUARANTEE_DAYS = 7;

export type Bump = { key: "planner" | "casal"; name: string; price: number; pitch: string; hideFor?: Tier };

/** Order bumps: aparecem só no checkout, não na landing. */
export const BUMPS: Bump[] = [
  {
    key: "planner",
    name: "Planner 2027 para imprimir",
    price: 9.9,
    pitch: "Os seus 12 meses em páginas prontas para imprimir, com o tema de cada mês, as suas metas e um check-in. Para deixar na geladeira ou na agenda.",
  },
  {
    key: "casal",
    name: "Mapa do Casal 2027",
    price: 14.9,
    pitch: "Coloque a data de quem você ama e veja como o ano de vocês dois conversa: onde fluem, onde travam e um ritual para fazer juntos.",
    hideFor: "p",
  },
];

/** Mapeamento de IDs de plano do gateway → tier (checkout próprio; vazio por enquanto). */
export const PLAN_TIER: Record<string, Tier> = {};
export const tierOf = (v: string | null | undefined, payplan?: string | null): Tier =>
  (payplan && PLAN_TIER[payplan]) || (v === "e" || v === "p" ? v : "c");
export const has = (t: Tier, need: Tier) => ["e", "c", "p"].indexOf(t) >= ["e", "c", "p"].indexOf(need);

/** Melhor mês de 2027: primeiro mês pessoal 8 (colheita), senão 1 (início), senão 3 (expansão). */
export function bestMonth(birth: { day: number; month: number }) {
  const ms = personalMonths(birth);
  for (const want of [8, 1, 3]) {
    const i = ms.indexOf(want);
    if (i >= 0) return { index: i, number: want };
  }
  return { index: 0, number: ms[0] };
}
