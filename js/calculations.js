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

// Energy from macros: about 4 kcal per gram of protein, 9 of fat and 4 of carbs.
export function kcalFromMacros({ protein, fat, carbs }) {
  return protein * 4 + fat * 9 + carbs * 4;
}

export function totalOf(entries) {
  const total = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  for (const entry of entries) {
    const values = valuesForAmount(entry.per100, entry.amount);
    for (const key of Object.keys(total)) total[key] += values[key];
  }
  return total;
}

// How full a progress bar is, from 0 to 1. It stays full when over the target.
export function progress(value, target) {
  return Math.min(value / target, 1);
}

// Rounding is for the screen only. 1187.6 becomes 1,188.
export function formatWhole(value) {
  return Math.round(value).toLocaleString("en-AU");
}

// 7.2 stays 7.2 and 42.0 becomes 42.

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

function toDate(day) {
  const [year, month, dayOfMonth] = day.split("-").map(Number);
  return new Date(year, month - 1, dayOfMonth);
}

// "2026-12-27" becomes "Sunday 27 Dec".
export function formatDay(day) {
  const options = { weekday: "long", day: "numeric", month: "short" };
  return toDate(day).toLocaleDateString("en-AU", options).replace(",", "");
}

export function formatWeekday(day) {
  return toDate(day).toLocaleDateString("en-AU", { weekday: "short" });
}

export function addDays(day, count) {
  const date = toDate(day);
  date.setDate(date.getDate() + count);
  return dayOf(toLocalDateTime(date));
}

// The days to choose from, oldest first and ending today:
// four weeks, or back to the first entry if that is longer ago.
export function daysToShow(entries, today) {
  let first = addDays(today, -27);
  for (const entry of entries) {
    if (dayOf(entry.eatenAt) < first) first = dayOf(entry.eatenAt);
  }
  const days = [];
  for (let day = first; day <= today; day = addDays(day, 1)) days.push(day);
  return days;
}

// A picked time belongs to the day on screen. With no picked time, food logged
// on today's page gets the real date too, in case midnight has just passed.
export function chooseEatenAt({ day, isToday, pickedTime, now }) {
  if (pickedTime) return `${day}T${pickedTime}`;
  return isToday ? now : `${day}T${timeOf(now)}`;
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

// Checks the label values. Returns { per100, errors }.
// per100 is null if anything is wrong.
export function readPer100(typed) {
  const errors = {};
  const numbers = {};
  for (const field of ["energy", "protein", "fat", "carbs"]) {
    const result = readNumber(typed[field]);
    if (result.error) errors[field] = result.error;
    numbers[field] = result.value;
  }
  if (Object.keys(errors).length > 0) return { per100: null, errors };

  const { energy, protein, fat, carbs } = numbers;
  const kcal = typed.energyUnit === "kJ" ? kjToKcal(energy) : energy;
  return { per100: { kcal, protein, fat, carbs }, errors };
}

// Checks what was typed for a new food.
// Returns { food, errors }. food is null if anything is wrong.
export function readFood(typed) {
  const { per100, errors } = readPer100(typed);
  const name = typed.name.trim();
  if (name === "") errors.name = "Fill this in";
  if (Object.keys(errors).length > 0) return { food: null, errors };
  return { food: { name, unit: typed.unit, per100 }, errors };
}
