import data from "@/content/pt-esferas.json";
import { personalYear } from "./numerology.ts";
import { hiddenTalent, lifePath, nameNumbers, psychic } from "./life.ts";

type Ctx = "caminho" | "expressao" | "alma" | "personalidade" | "dia" | "ano";

export const ESF = data as {
  titulos: Record<string, string>;
  essencias: Record<string, string>;
  colorHex: Record<string, string>;
  colorName: Record<string, string>;
  ano: Record<string, { nome: string; luz: string; sombra: string }>;
  leituras: Record<string, Record<Ctx, string>>;
};

export type Esfera = { key: string; title: string; symbol: string; intro: string; n: number; ctx: Ctx; mantra?: string };

/** As 7 Esferas do método NPS (Numerologia Pitagórica Sistêmica), na ordem do Mapa do Rodrygo. */
export function esferas(name: string, birth: { day: number; month: number; year: number }, year = 2027): Esfera[] {
  const n = nameNumbers(name);
  return [
    { key: "alma", title: "Esfera da Alma", symbol: "◐", ctx: "alma", n: n.soul, intro: "Calculada com as vogais do seu nome de nascimento. Revela o que a sua alma realmente deseja, mesmo que você nem sempre diga." },
    { key: "imagen", title: "Esfera da Imagem", symbol: "◑", ctx: "personalidade", n: n.personality, intro: "Calculada com as consoantes do seu nome. É a primeira impressão que você causa: como as pessoas veem você antes de conhecê-la." },
    { key: "expresion", title: "Esfera da Expressão", symbol: "◈", ctx: "expressao", n: n.expression, intro: "A soma de todas as letras do seu nome. Mostra os seus talentos naturais e a forma como você age no mundo." },
    { key: "talento", title: "Talento Oculto", symbol: "✦", ctx: "alma", n: hiddenTalent(name), intro: "A união da sua Alma com a sua Expressão. Um dom que já existe em você e que desperta com permissão e prática.", mantra: "PERMISSÃO + TREINO = EXCELÊNCIA" },
    { key: "psiquica", title: "Esfera Psíquica", symbol: "◎", ctx: "dia", n: psychic(birth.day), intro: "O seu dia de nascimento. Fala do seu jeito espontâneo de pensar e reagir." },
    { key: "destino", title: "Esfera do Destino", symbol: "◉", ctx: "caminho", n: lifePath(birth.day, birth.month, birth.year), intro: "A sua data de nascimento completa. É o caminho que você veio percorrer: a sua missão nesta vida." },
    { key: "ano", title: `Ano Pessoal ${year}`, symbol: "◷", ctx: "ano", n: personalYear(birth, year).number, intro: "A energia que acompanha você neste ciclo. O seu ano pessoal muda no dia do seu aniversário." },
  ];
}

/** Versão essencial: as 3 esferas que mais pesam (Alma, Expressão e Destino). */
export const ESENCIALES = ["alma", "expresion", "destino"];
