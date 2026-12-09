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

export const TIERS: TierInfo[] = [
  {
    key: "e",
    name: "Revelação",
    price: 19,
    pitch: "Para saber o que o número do seu ano revela.",
    items: [
      "Seu Ano Pessoal 2027 explicado a fundo: chega de atravessar o ano no escuro",
      "O que ele traz para o amor, o trabalho e o dinheiro, e o seu mundo interior",
      "O grande desafio do seu ano e 3 conselhos para atravessá-lo",
      "Sua afirmação 2027 para começar cada dia",
    ],
    cta: "Quero a Revelação",
  },
  {
    key: "c",
    name: "Calendário de Ouro",
    price: 39,
    pitch: "Para planejar o seu 2027, não só ler sobre ele.",
    items: [
      "Tudo da Revelação",
      "Painel interativo mês a mês: você abre o mês e sabe onde colocar a sua energia",
      "Suas metas de cada mês alinhadas ao seu número: menos força de vontade, mais timing",
      "Seus 11 Dias de Ouro: as datas para começar, assinar ou pedir",
    ],
    cta: "Quero o Calendário de Ouro",
  },
  {
    key: "p",
    name: "Mestre 11",
    price: 47,
    tag: "Mais completo",
    pitch: "O ano 11 inteiro: você, o seu mapa de vida e quem você ama.",
    items: [
      "Tudo do Calendário de Ouro",
      "Seu Mapa das 7 Esferas completo (alma, talento, destino…), que sozinho já custa R$ 47: aqui ele vem com todo o resto",
      "Compatibilidade 2027 sem limite: como o seu ano conversa com o do seu par, da sua família ou do seu sócio",
      "Seu ciclo de 9 anos (2026–2034): de onde você vem e para onde está indo",
    ],
    cta: "Quero o Mestre 11",
  },
];

export const GUARANTEE_DAYS = 7;

export type Bump = { key: "planner" | "casal"; name: string; price: number; pitch: string; hideFor?: Tier };

/** Order bumps: aparecem só no checkout, não na landing. */
export const BUMPS: Bump[] = [
  {
    key: "planner",
    name: "Planner 2027 para imprimir",
    price: 9.9,
    pitch: "Os 12 meses do seu ano em páginas prontas para imprimir: tema do mês, metas e check-in. Para deixar na geladeira, na agenda ou na mesa de cabeceira.",
  },
  {
    key: "casal",
    name: "Mapa do Casal 2027",
    price: 14.9,
    pitch: "Coloque a data de quem você ama e veja a energia que vocês compartilham em 2027: onde fluem, onde travam e um ritual para fazer juntos.",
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
