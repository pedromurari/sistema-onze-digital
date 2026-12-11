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
    "Mapa das 7 Esferas completo (alma, talento, destino…), que sozinho custa R$ 47",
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

/** 10/12/2026 (Pedro): mesma entrega e mesmo preço (plano "p"), vendida pela dor que a pessoa marcou no vídeo. */
export type Dor = "dinheiro" | "amor" | "casa" | "trabalho";
/** `cartoes` = [palavra da fala que faz aparecer, ícone, texto]; `trava` e `g3` = palavras que trocam a cena. */
export type OfertaDor = { nome: string; artigo: string; icone: string; trancado: string; destaque: string; trava: string; cartoes: [string, string, string][]; g3: string; items: string[] };
const ESFERAS47 = "(Mapa das 7 Esferas, que sozinho custa R$ 47)";
export const OFERTAS: Record<Dor, OfertaDor> = {
  dinheiro: {
    nome: "Mapa do Dinheiro 2027", artigo: "o meu Mapa do Dinheiro", icone: "💰", trancado: "Seu Número do Dinheiro", destaque: "Descubra por que o seu dinheiro não sobra", trava: "faltou",
    cartoes: [["disse", "🤐", "Tem vergonha de cobrar"], ["dinheiro", "🫴", "Resolve a vida de todo mundo"], ["sobra.", "💸", "Cai na conta e some"]], g3: "ainda",
    items: ["Por que o seu dinheiro vai embora e o que fazer diferente", "O seu 2027 mês a mês: quando arriscar, segurar ou pedir", `O talento que pode virar dinheiro ${ESFERAS47}`],
  },
  amor: {
    nome: "Mapa do Casal 2027", artigo: "o meu Mapa do Casal", icone: "❤️", trancado: "Vocês dois, lado a lado", destaque: "Entenda o que desgasta vocês dois", trava: "faltou",
    cartoes: [["disse", "⚡", "Briga por coisa pequena"], ["relacionamento", "🔥", "Um quer mudar tudo"], ["desgasta.", "🛋️", "O outro quer sossego"], ["desgasta.", "🤐", "Um fala, o outro se fecha"]], g3: "ainda",
    items: ["O que une, o que faz vocês baterem de frente e um ritual a dois", "O seu 2027 mês a mês: quando conversar e quando respirar", `O que você busca no amor, lá no fundo ${ESFERAS47}`],
  },
  casa: {
    nome: "Mapa da Alma 2027", artigo: "o meu Mapa da Alma", icone: "🌷", trancado: "Seu Número da Alma", destaque: "O que você quer de verdade e deixou para depois", trava: "faltou",
    cartoes: [["disse", "🏠", "A casa"], ["cuida", "👨‍👩‍👧", "A família"], ["todos", "💼", "O trabalho"], ["sobra", "🪫", "E você, por último"]], g3: "ainda",
    items: ["O que te faz bem e o que não dá mais pra carregar sozinha", "O seu 2027 mês a mês: quando dizer não e quando descansar", `Como os outros veem você e por que sobra tudo ${ESFERAS47}`],
  },
  trabalho: {
    nome: "Mapa do Talento 2027", artigo: "o meu Mapa do Talento", icone: "💎", trancado: "Seu Talento Oculto", destaque: "Descubra no que você é boa de verdade", trava: "faltou",
    cartoes: [["disse", "🏋️‍♀️", "Faz o seu e o dos outros"], ["muito", "🏃‍♀️", "Quem faz metade passa na frente"], ["lugar.", "😮‍💨", "Se mata no que nem é o seu forte"]], g3: "ainda",
    items: ["O seu dom natural e como usar ele a seu favor", "O seu 2027 mês a mês: quando aparecer e quando se preparar", `O seu caminho: liderar, ensinar, criar ou cuidar ${ESFERAS47}`],
  },
};
export const ofertaDe = (dor: string | null | undefined): OfertaDor | null => OFERTAS[dor as Dor] ?? null;

/**
 * 11/12/2026 (Pedro): o card do video segue com os 3 itens da dor dela -- enxuto, como ele pediu
 * em 10/12. Mas no CHECKOUT a pessoa ja decidiu pagar, e ali ver so 3 de 7 esconde valor. Entao o
 * resumo do pedido leva os 3 dela + os 4 que nao aparecem em nenhum deles (os indices 0, 1 e 4 de
 * COMPLETO sao a versao generica dos 3 da dor, por isso ficam de fora).
 */
export const itensCheckout = (dor: string | null | undefined): string[] => {
  const o = ofertaDe(dor);
  const extras = [COMPLETO.items[2], COMPLETO.items[3], COMPLETO.items[5], COMPLETO.items[6]];
  return o ? [...o.items, ...extras] : COMPLETO.items;
};
