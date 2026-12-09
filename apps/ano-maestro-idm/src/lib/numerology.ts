export const TARGET_YEAR = 2027;

const digitSum = (n: number) =>
  String(Math.abs(n))
    .split("")
    .reduce((s, d) => s + Number(d), 0);

/** Reduce to a single digit 1–9 (Pythagorean). */
export function reduce(n: number): number {
  let x = n;
  while (x > 9) x = digitSum(x);
  return x;
}

export type BirthDate = { day: number; month: number; year?: number };

export function isValidBirth({ day, month, year }: BirthDate): boolean {
  if (!Number.isInteger(day) || !Number.isInteger(month)) return false;
  if (month < 1 || month > 12 || day < 1) return false;
  const y = year ?? 2000; // leap year by default so 29/02 is accepted
  const max = new Date(Date.UTC(y, month, 0)).getUTCDate();
  if (day > max) return false;
  if (year !== undefined && (year < 1900 || year > TARGET_YEAR)) return false;
  return true;
}

/**
 * Personal Year (método NPS do Rodrygo): soma dos dígitos de dia + mês + ano de referência,
 * reduzida até 1-9, sem número mestre. O ano pessoal vira no aniversário, não em 1º de janeiro.
 */
export function personalYear(birth: BirthDate, year = TARGET_YEAR) {
  const raw = digitSum(birth.day) + digitSum(birth.month) + digitSum(year);
  return { number: reduce(raw), raw };
}

export type Cycle = { refYear: number; now: number; next: number; turnDay: number; turnMonth: number; turnYear: number };

/** Ano pessoal vigente hoje (ano do último aniversário) e o próximo, que começa no próximo aniversário. */
export function yearCycle(birth: { day: number; month: number }, today = new Date()): Cycle {
  const y = today.getFullYear();
  const passed = today.getMonth() + 1 > birth.month || (today.getMonth() + 1 === birth.month && today.getDate() >= birth.day);
  const refYear = passed ? y : y - 1;
  return {
    refYear,
    now: personalYear(birth, refYear).number,
    next: personalYear(birth, refYear + 1).number,
    turnDay: birth.day,
    turnMonth: birth.month,
    turnYear: refYear + 1,
  };
}

/** Personal Month = reduce(ano pessoal vigente naquele mês + mês do calendário). */
export function personalMonth(py: number, calendarMonth: number): number {
  return reduce(py + calendarMonth);
}

/**
 * Os 12 meses de 2027. Antes do mês do aniversário a pessoa ainda vive o ano pessoal de 2026;
 * a partir do mês do aniversário entra no ano pessoal de 2027.
 */
export function personalMonths(birth: BirthDate, year = TARGET_YEAR): number[] {
  const before = personalYear(birth, year - 1).number;
  const after = personalYear(birth, year).number;
  return Array.from({ length: 12 }, (_, i) => personalMonth(i + 1 < birth.month ? before : after, i + 1));
}

/** Universal year of the target year, keeping the master number (2027 → 11). */
export function universalYear(year = TARGET_YEAR) {
  const raw = digitSum(year);
  return { raw, number: reduce(raw) };
}

/** Ano pessoal vigente numa data exata (vira no aniversário). Igual ao anoPessoalNaData do Mapa 7 Esferas. */
export function personalYearAt(birth: BirthDate, day: number, month: number, year = TARGET_YEAR): number {
  const before = month < birth.month || (month === birth.month && day < birth.day);
  return personalYear(birth, before ? year - 1 : year).number;
}

export type GoldenDate = { day: number; month: number; pMonth: number; pDay: number };

/**
 * Días de Oro (regra do Mapa 7 Esferas do Rodrygo): dia pessoal 1 (começar) ou 8 (assinar, negociar)
 * dentro de um mês pessoal de avanço (1, 3 ou 8). Ficam 11, espalhadas pelo ano em rodízio entre os meses.
 */
export function goldenDates(birth: BirthDate, year = TARGET_YEAR, max = 11): GoldenDate[] {
  const all: GoldenDate[] = [];
  for (let m = 1; m <= 12; m++) {
    const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
    for (let d = 1; d <= last; d++) {
      const pMonth = reduce(personalYearAt(birth, d, m, year) + m);
      const pDay = reduce(pMonth + digitSum(d));
      if ([1, 3, 8].includes(pMonth) && (pDay === 1 || pDay === 8)) all.push({ day: d, month: m, pMonth, pDay });
    }
  }
  if (all.length <= max) return all;
  const byMonth = new Map<number, GoldenDate[]>();
  for (const c of all) byMonth.set(c.month, [...(byMonth.get(c.month) ?? []), c]);
  const months = [...byMonth.keys()].sort((a, b) => a - b);
  const picked: GoldenDate[] = [];
  for (let round = 0; picked.length < max; round++) {
    let found = false;
    for (const m of months) {
      if (picked.length >= max) break;
      const list = byMonth.get(m)!;
      const idx = round % 2 === 0 ? Math.floor(round / 2) : list.length - 1 - Math.floor(round / 2);
      if (idx >= 0 && idx < list.length && !picked.includes(list[idx])) { picked.push(list[idx]); found = true; }
    }
    if (!found) break;
  }
  return picked.sort((a, b) => a.month - b.month || a.day - b.day);
}
