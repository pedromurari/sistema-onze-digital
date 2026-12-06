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
 * Personal Year = reduce(reduce(day) + reduce(month) + reduce(year)).
 * `masterPath` is true when the sum before the last reduction is 11 or 22,
 * so the year carries a master-number undertone.
 */
export function personalYear(birth: BirthDate, year = TARGET_YEAR) {
  const raw = reduce(birth.day) + reduce(birth.month) + reduce(year);
  return { number: reduce(raw), raw, masterPath: raw === 11 || raw === 22 };
}

/** Personal Month = reduce(personal year + calendar month). */
export function personalMonth(py: number, calendarMonth: number): number {
  return reduce(py + calendarMonth);
}

export function personalMonths(py: number): number[] {
  return Array.from({ length: 12 }, (_, i) => personalMonth(py, i + 1));
}

/** Universal year of the target year, keeping the master number (2027 → 11). */
export function universalYear(year = TARGET_YEAR) {
  const raw = digitSum(year);
  return { raw, number: reduce(raw) };
}
