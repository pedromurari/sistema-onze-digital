import { reduce } from "./numerology.ts";

const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);
const MASTERS = [11, 22, 33];

/** Reduce keeping master numbers 11, 22 and 33. */
export function reduceMaster(n: number): number {
  let x = n;
  while (x > 9 && !MASTERS.includes(x)) x = digitSum(x);
  return x;
}

/** Esfera do Destino (Caminho de Vida): soma dos dígitos de dia + mês + ano, mantendo 11/22/33. */
export function lifePath(day: number, month: number, year: number): number {
  return reduceMaster(digitSum(day) + digitSum(month) + digitSum(year));
}

/** Esfera Psíquica: o dia de nascimento reduzido a 1-9. */
export const psychic = (day: number) => reduce(day);

const letterValue = (ch: string) => ((ch.charCodeAt(0) - 97) % 9) + 1; // a=1 … i=9, j=1 …
const VOWELS = new Set(["a", "e", "i", "o", "u"]);

/**
 * Tabela pitagórica, Y como consoante. Expressão mantém mestres; Alma (vogais) e Imagem (consoantes)
 * reduzem até 1-9; Talento Oculto = Alma + Expressão, mantendo mestres. Igual ao Mapa 7 Esferas.
 */
export function nameNumbers(fullName: string) {
  const letters = fullName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .split("");
  const sum = (f: (c: string) => boolean) => letters.filter(f).reduce((s, c) => s + letterValue(c), 0);
  return {
    expression: reduceMaster(sum(() => true)),
    soul: reduce(sum((c) => VOWELS.has(c))),
    personality: reduce(sum((c) => !VOWELS.has(c))),
  };
}

export function hiddenTalent(fullName: string) {
  const n = nameNumbers(fullName);
  return reduceMaster(n.soul + n.expression);
}

/** Couple dynamic for 2027 = reduce(personal year A + personal year B). */
export const coupleNumber = (pyA: number, pyB: number) => reduce(pyA + pyB);
