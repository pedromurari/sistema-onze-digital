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
