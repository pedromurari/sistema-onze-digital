import data from "@/content/es-esferas.json";
import { personalYear } from "./numerology.ts";
import { hiddenTalent, lifePath, nameNumbers, psychic } from "./life.ts";

type Ctx = "caminho" | "expressao" | "alma" | "personalidade" | "dia" | "ano";

export const ESF = data as {
  titulos: Record<string, string>;
  essencias: Record<string, string>;
  colorHex: Record<string, string>;
  ano: Record<string, { nome: string; luz: string; sombra: string }>;
  leituras: Record<string, Record<Ctx, string>>;
};

export type Esfera = { key: string; title: string; symbol: string; intro: string; n: number; ctx: Ctx; mantra?: string };

/** As 7 Esferas do método NPS (Numerologia Pitagórica Sistêmica), na ordem do Mapa do Rodrygo. */
export function esferas(name: string, birth: { day: number; month: number; year: number }, year = 2027): Esfera[] {
  const n = nameNumbers(name);
  return [
    { key: "alma", title: "Esfera del Alma", symbol: "◐", ctx: "alma", n: n.soul, intro: "Calculada con las vocales de tu nombre de nacimiento. Revela lo que tu alma desea de verdad, aunque no siempre lo digas." },
    { key: "imagen", title: "Esfera de la Imagen", symbol: "◑", ctx: "personalidade", n: n.personality, intro: "Calculada con las consonantes de tu nombre. Es la primera impresión que causas: cómo te ven antes de conocerte." },
    { key: "expresion", title: "Esfera de la Expresión", symbol: "◈", ctx: "expressao", n: n.expression, intro: "La suma de todas las letras de tu nombre. Muestra tus talentos naturales y la forma en que actúas en el mundo." },
    { key: "talento", title: "Talento Oculto", symbol: "✦", ctx: "alma", n: hiddenTalent(name), intro: "La unión de tu Alma con tu Expresión. Un don que ya está en ti y que se despierta con permiso y práctica.", mantra: "PERMISO + ENTRENAMIENTO = EXCELENCIA" },
    { key: "psiquica", title: "Esfera Psíquica", symbol: "◎", ctx: "dia", n: psychic(birth.day), intro: "Tu día de nacimiento. Habla de tu forma espontánea de pensar y reaccionar." },
    { key: "destino", title: "Esfera del Destino", symbol: "◉", ctx: "caminho", n: lifePath(birth.day, birth.month, birth.year), intro: "Tu fecha de nacimiento completa. Es el camino que viniste a recorrer: tu misión en esta vida." },
    { key: "ano", title: `Año Personal ${year}`, symbol: "◷", ctx: "ano", n: personalYear(birth, year).number, intro: "La energía que te acompaña en este ciclo. Tu año personal cambia el día de tu cumpleaños." },
  ];
}

/** Versión esencial: las 3 esferas que más pesan (Alma, Expresión y Destino). */
export const ESENCIALES = ["alma", "expresion", "destino"];
