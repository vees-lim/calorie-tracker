import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { loadData, logNewFood, logSavedFood } from "../js/storage.js";

const KEY = "calorie-tracker-v1";
const milk = { name: "Milk", unit: "ml", per100: { kcal: 65, protein: 3.4, fat: 3.5, carbs: 4.8 } };

// A stand-in for the phone's storage, emptied before each test.
let stored;
beforeEach(() => {
  stored = new Map();
  globalThis.localStorage = {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
  };
});

test("starts empty and on kJ", () => {
  assert.deepEqual(loadData(), { version: 1, foods: [], entries: [], energyUnit: "kJ" });
});

test("a new food is saved and logged together", () => {
  logNewFood(milk, 250, "2026-12-27T08:00", "kcal");
  const { foods, entries, energyUnit } = loadData();
  assert.equal(foods.length, 1);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].foodId, foods[0].id);
  assert.equal(entries[0].unit, "ml");
  assert.deepEqual(entries[0].per100, milk.per100);
  assert.equal(energyUnit, "kcal");
});

test("logging a saved food adds an entry, not another food", () => {
  logNewFood(milk, 250, "2026-12-27T08:00", "kJ");
  logSavedFood(loadData().foods[0], 100, "2026-12-27T20:00");
  assert.equal(loadData().foods.length, 1);
  assert.equal(loadData().entries.length, 2);
});

test("damaged data is reported and left alone", () => {
  for (const damaged of ["{oops", "null", '{"foods":[]}']) {
    stored.set(KEY, damaged);
    assert.throws(() => loadData());
    assert.throws(() => logNewFood(milk, 1, "2026-12-27T08:00", "kJ"));
    assert.equal(stored.get(KEY), damaged);
  }
});
