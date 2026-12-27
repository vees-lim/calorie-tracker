// Maths, dates and input checks.
// Nothing in this file touches the screen or the phone's storage,
// so every function here can be tested on its own.

const KJ_PER_KCAL = 4.184;

// ---------- Maths ----------

export function kjToKcal(kj) {
  return kj / KJ_PER_KCAL;
}

// Entry value = per-100 value x amount / 100. Not rounded.
export function valuesForAmount(per100, amount) {
  return {
    kcal: (per100.kcal * amount) / 100,
    protein: (per100.protein * amount) / 100,
    fat: (per100.fat * amount) / 100,
    carbs: (per100.carbs * amount) / 100,
  };
}

// Rounding is for the screen only. 7.2 stays 7.2 and 42.0 becomes 42.
export function formatKcal(value) {
  return String(Math.round(value));
}

export function formatGrams(value) {
  return String(Math.round(value * 10) / 10);
}

// ---------- Dates ----------
// Dates are kept as local text, such as "2026-12-27T12:42".
// Plain text has no time zone, so travelling cannot move an entry.

export function toLocalDateTime(date) {
  const twoDigits = (number) => String(number).padStart(2, "0");
  const day = [date.getFullYear(), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join("-");
  return `${day}T${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

export function dayOf(localDateTime) {
  return localDateTime.slice(0, 10);
}

export function timeOf(localDateTime) {
  return localDateTime.slice(11, 16);
}

export function formatDay(day) {
  const [year, month, dayOfMonth] = day.split("-").map(Number);
  return new Date(year, month - 1, dayOfMonth).toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function entriesForDay(entries, day) {
  return entries
    .filter((entry) => dayOf(entry.eatenAt) === day)
    .sort((a, b) => a.eatenAt.localeCompare(b.eatenAt));
}

// ---------- Saved foods ----------

function simplify(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function findFoodByName(foods, name) {
  return foods.find((food) => simplify(food.name) === simplify(name));
}

export function searchFoods(foods, text) {
  return foods
    .filter((food) => simplify(food.name).includes(simplify(text)))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- Input checks ----------

// Returns { value } when the text is a usable number, or { error } when not.
export function readNumber(text) {
  const trimmed = text.trim();
  if (trimmed === "") return { error: "Fill this in" };
  if (/^-/.test(trimmed)) return { error: "Can't be negative" };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(trimmed)) return { error: "Numbers only" };
  return { value: Number(trimmed) };
}

export function readAmount(text) {
  const result = readNumber(text);
  if (result.value === 0) return { error: "Must be above zero" };
  return result;
}

// Checks what was typed for a new food.
// Returns { food, errors }. food is null if anything is wrong.
export function readFood(typed) {
  const errors = {};
  const name = typed.name.trim();
  if (name === "") errors.name = "Fill this in";

  const numbers = {};
  for (const field of ["energy", "protein", "fat", "carbs"]) {
    const result = readNumber(typed[field]);
    if (result.error) errors[field] = result.error;
    numbers[field] = result.value;
  }
  if (Object.keys(errors).length > 0) return { food: null, errors };

  const { energy, protein, fat, carbs } = numbers;
  const kcal = typed.energyUnit === "kJ" ? kjToKcal(energy) : energy;
  return { food: { name, unit: typed.unit, per100: { kcal, protein, fat, carbs } }, errors };
}
