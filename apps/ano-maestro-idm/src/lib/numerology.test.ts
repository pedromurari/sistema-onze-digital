import { test } from "node:test";
import assert from "node:assert/strict";
import {
  reduce,
  personalYear,
  personalMonth,
  personalMonths,
  universalYear,
  isValidBirth,
} from "./numerology.ts";

test("reduce", () => {
  assert.equal(reduce(2027), 2);
  assert.equal(reduce(29), 2);
  assert.equal(reduce(9), 9);
  assert.equal(reduce(18), 9);
});

test("universal year 2027 is 11/2", () => {
  assert.deepEqual(universalYear(2027), { raw: 11, number: 2 });
});

test("personal year 2027", () => {
  // 14/03: 5 + 3 + 2 = 10 → 1
  assert.equal(personalYear({ day: 14, month: 3 }).number, 1);
  // 29/12: 2 + 3 + 2 = 7
  assert.equal(personalYear({ day: 29, month: 12 }).number, 7);
  // 07/02: 7 + 2 + 2 = 11 → 2, master path
  const p = personalYear({ day: 7, month: 2 });
  assert.equal(p.number, 2);
  // 01/01: 1 + 1 + 2 = 4
  assert.equal(personalYear({ day: 1, month: 1 }).number, 4);
});

test("personal months", () => {
  assert.equal(personalMonth(1, 1), 2);
  assert.equal(personalMonth(9, 12), 3);
  assert.equal(personalMonths({ day: 7, month: 2 }).length, 12);
});

test("birth validation", () => {
  assert.equal(isValidBirth({ day: 29, month: 2 }), true);
  assert.equal(isValidBirth({ day: 29, month: 2, year: 2001 }), false);
  assert.equal(isValidBirth({ day: 31, month: 4 }), false);
  assert.equal(isValidBirth({ day: 0, month: 1 }), false);
  assert.equal(isValidBirth({ day: 12, month: 13 }), false);
});

import { lifePath, nameNumbers, reduceMaster, coupleNumber } from "./life.ts";

test("reduceMaster keeps 11/22/33", () => {
  assert.equal(reduceMaster(29), 11);
  assert.equal(reduceMaster(38), 11);
  assert.equal(reduceMaster(44), 8);
  assert.equal(reduceMaster(33), 33);
});

test("life path and name numbers", () => {
  assert.equal(lifePath(7, 2, 1985), 5);
  const n = nameNumbers("Lucía Gómez");
  assert.equal(n.expression, reduceMaster(3 + 3 + 3 + 9 + 1 + 7 + 6 + 4 + 5 + 8));
  assert.equal(n.soul, 6);
  assert.equal(coupleNumber(5, 7), 3);
});

import { goldenDates, personalYearAt } from "./numerology.ts";

test("golden dates follow Rodrygo's rule", () => {
  const b = { day: 7, month: 10 };
  assert.equal(personalYearAt(b, 1, 3), personalYear(b, 2026).number);
  assert.equal(personalYearAt(b, 8, 10), personalYear(b, 2027).number);
  const g = goldenDates(b);
  assert.ok(g.length > 0 && g.length <= 11);
  for (const x of g) assert.ok([1, 3, 8].includes(x.pMonth) && [1, 8].includes(x.pDay));
});
