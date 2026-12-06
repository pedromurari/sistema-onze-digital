import { reduce } from "./numerology.ts";

const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);
const MASTERS = [11, 22, 33];

/** Reduce keeping master numbers 11, 22 and 33. */
export function reduceMaster(n: number): number {
  let x = n;
  while (x > 9 && !MASTERS.includes(x)) x = digitSum(x);
  return x;
}

/** Life Path = reduceMaster(reduceMaster(day) + reduceMaster(month) + reduceMaster(year)). */
export function lifePath(day: number, month: number, year: number): number {
  return reduceMaster(reduceMaster(day) + reduceMaster(month) + reduceMaster(year));
}

const letterValue = (ch: string) => ((ch.charCodeAt(0) - 97) % 9) + 1; // a=1 … i=9, j=1 …
const VOWELS = new Set(["a", "e", "i", "o", "u"]);

/** Pythagorean name numbers: Expression (all letters), Soul (vowels), Personality (consonants). */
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
    soul: reduceMaster(sum((c) => VOWELS.has(c))),
    personality: reduceMaster(sum((c) => !VOWELS.has(c))),
  };
}

/** Couple dynamic for 2027 = reduce(personal year A + personal year B). */
export const coupleNumber = (pyA: number, pyB: number) => reduce(pyA + pyB);
