// Run with: npm test
// Sydney is far from UTC, so a UTC mistake in the date logic would fail here.
process.env.TZ = "Australia/Sydney";

import test from "node:test";
import assert from "node:assert/strict";
import * as calc from "../js/calculations.js";

const porkMince = { kcal: 131, protein: 21, fat: 5, carbs: 1 };
const sourdough = { kcal: 275, protein: 9, fat: 1, carbs: 53 };

function assertClose(actual, expected) {
  for (const key of Object.keys(expected)) {
    assert.ok(Math.abs(actual[key] - expected[key]) < 1e-9, `${key}: ${actual[key]} is not ${expected[key]}`);
  }
}

const typedFood = {
  name: " Pork mince ", unit: "g", energyUnit: "kcal",
  energy: "131", protein: "21", fat: "5", carbs: "1",
};

test("200 g pork mince matches SPEC.md", () => {
  assertClose(calc.valuesForAmount(porkMince, 200), { kcal: 262, protein: 42, fat: 10, carbs: 2 });
});

test("80 g sourdough matches SPEC.md", () => {
  assertClose(calc.valuesForAmount(sourdough, 80), { kcal: 220, protein: 7.2, fat: 0.8, carbs: 42.4 });
});

test("decimal amounts work", () => {
  assertClose(calc.valuesForAmount(porkMince, 12.5), { kcal: 16.375, protein: 2.625, fat: 0.625, carbs: 0.125 });
});

test("rounding for the screen", () => {
  assert.equal(calc.formatWhole(130.97), "131");
  assert.equal(calc.formatWhole(1187.6), "1,188");
  assert.equal(calc.formatGrams(7.2), "7.2");
  assert.equal(calc.formatGrams(42.04), "42");
});

test("kJ is converted to kcal and not rounded", () => {
  const { food } = calc.readFood({ ...typedFood, energyUnit: "kJ", energy: "548" });
  assert.equal(food.per100.kcal, 548 / 4.184);
});

test("kcal is kept as typed and the name is trimmed", () => {
  const { food, errors } = calc.readFood(typedFood);
  assert.deepEqual(errors, {});
  assert.deepEqual(food, { name: "Pork mince", unit: "g", per100: porkMince });
});

test("23:59 and 00:01 land on different local days", () => {
  const before = calc.toLocalDateTime(new Date(2026, 11, 27, 23, 59));
  const after = calc.toLocalDateTime(new Date(2026, 11, 28, 0, 1));
  assert.equal(before, "2026-12-27T23:59");
  assert.equal(after, "2026-12-28T00:01");
  const entries = [{ eatenAt: before }, { eatenAt: after }];
  assert.deepEqual(calc.entriesForDay(entries, "2026-12-27"), [entries[0]]);
  assert.deepEqual(calc.entriesForDay(entries, "2026-12-28"), [entries[1]]);
});

test("a day's entries are in time order", () => {
  const entries = [{ eatenAt: "2026-12-27T18:00" }, { eatenAt: "2026-12-27T08:00" }];
  assert.deepEqual(calc.entriesForDay(entries, "2026-12-27").map((e) => calc.timeOf(e.eatenAt)), ["08:00", "18:00"]);
});

test("the day heading shows the right weekday", () => {
  assert.equal(calc.formatDay("2026-12-27"), "Sunday 27 Dec");
  assert.equal(calc.formatWeekday("2026-12-27"), "Sun");
});

test("pork mince plus sourdough matches the total in SPEC.md", () => {
  const entries = [{ per100: porkMince, amount: 200 }, { per100: sourdough, amount: 80 }];
  assertClose(calc.totalOf(entries), { kcal: 482, protein: 49.2, fat: 10.8, carbs: 44.4 });
  assertClose(calc.totalOf([]), { kcal: 0, protein: 0, fat: 0, carbs: 0 });
});

test("macros give an estimate of the energy", () => {
  assert.equal(calc.kcalFromMacros(porkMince), 133);
});

test("a progress bar stops at full", () => {
  assert.equal(calc.progress(908, 1816), 0.5);
  assert.equal(calc.progress(2000, 1816), 1);
});

test("adding days crosses months, years and clock changes", () => {
  assert.equal(calc.addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(calc.addDays("2028-03-01", -1), "2028-02-29");
  // Sydney's clocks change on 4 October 2026 and 4 April 2027.
  assert.equal(calc.addDays("2026-10-03", 2), "2026-10-05");
  assert.equal(calc.addDays("2027-04-03", 2), "2027-04-05");
});

test("the day strip covers four weeks, or back to the first entry", () => {
  const days = calc.daysToShow([{ eatenAt: "2026-12-20T08:00" }], "2026-12-27");
  assert.equal(days.length, 28);
  assert.equal(days.at(-1), "2026-12-27");
  assert.equal(calc.daysToShow([{ eatenAt: "2026-10-01T08:00" }], "2026-12-27")[0], "2026-10-01");
});

test("the time decides which day an entry belongs to", () => {
  const justAfterMidnight = "2026-12-28T00:05";
  const sunday = { day: "2026-12-27", now: justAfterMidnight };
  assert.equal(calc.chooseEatenAt({ ...sunday, isToday: true, pickedTime: "" }), justAfterMidnight);
  assert.equal(calc.chooseEatenAt({ ...sunday, isToday: true, pickedTime: "23:50" }), "2026-12-27T23:50");
  assert.equal(calc.chooseEatenAt({ ...sunday, isToday: false, pickedTime: "" }), "2026-12-27T00:05");
});

test("blank, negative and non-number values are rejected, zero is allowed", () => {
  assert.equal(calc.readNumber("  ").error, "Fill this in");
  assert.equal(calc.readNumber("-1").error, "Can't be negative");
  for (const text of ["abc", "1,5", "1.2.3", "1e9", "."]) {
    assert.equal(calc.readNumber(text).error, "Numbers only", text);
  }
  assert.equal(calc.readNumber("0").value, 0);
  assert.equal(calc.readNumber(".5").value, 0.5);
});

test("an amount of zero is rejected", () => {
  assert.equal(calc.readAmount("0").error, "Must be above zero");
  assert.equal(calc.readAmount("0.5").value, 0.5);
});

test("every wrong field is reported at once", () => {
  const { food, errors } = calc.readFood({ ...typedFood, name: " ", fat: "", carbs: "-2" });
  assert.equal(food, null);
  assert.deepEqual(Object.keys(errors).sort(), ["carbs", "fat", "name"]);
});

test("saved foods are found whatever the capitals or spaces", () => {
  const foods = [{ name: "Pork mince" }, { name: "Milk" }];
  assert.equal(calc.findFoodByName(foods, " PORK  mince "), foods[0]);
  assert.equal(calc.findFoodByName(foods, "Pork"), undefined);
  assert.deepEqual(calc.searchFoods(foods, "MIN"), [foods[0]]);
  assert.deepEqual(calc.searchFoods(foods, "").map((f) => f.name), ["Milk", "Pork mince"]);
});
