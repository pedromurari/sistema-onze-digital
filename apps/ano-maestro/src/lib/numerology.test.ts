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
  assert.equal(p.masterPath, true);
  // 01/01: 1 + 1 + 2 = 4
  assert.equal(personalYear({ day: 1, month: 1 }).number, 4);
});

test("personal months", () => {
  assert.equal(personalMonth(1, 1), 2);
  assert.equal(personalMonth(9, 12), 3);
  assert.equal(personalMonths(4).length, 12);
  assert.deepEqual(personalMonths(9).slice(0, 3), [1, 2, 3]);
});

test("birth validation", () => {
  assert.equal(isValidBirth({ day: 29, month: 2 }), true);
  assert.equal(isValidBirth({ day: 29, month: 2, year: 2001 }), false);
  assert.equal(isValidBirth({ day: 31, month: 4 }), false);
  assert.equal(isValidBirth({ day: 0, month: 1 }), false);
  assert.equal(isValidBirth({ day: 12, month: 13 }), false);
});
