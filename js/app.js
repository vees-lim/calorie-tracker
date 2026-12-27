// The screens: what is shown, and what each button does.
// The maths lives in calculations.js and the saving in storage.js.

import {
  chooseEatenAt, dayOf, daysToShow, entriesForDay, findFoodByName, formatDay,
  formatGrams, formatWeekday, formatWhole, kcalFromMacros, kjToKcal, progress,
  readAmount, readFood, readNumber, readPer100, searchFoods, timeOf,
  toLocalDateTime, totalOf, valuesForAmount,
} from "./calculations.js";
import { loadData, logNewFood, logSavedFood } from "./storage.js";

// Fixed for now. Settings (step 1A.3) will make these editable.
const TARGETS = { kcal: 1816, protein: 156, fat: 60, carbs: 161 };

const byId = (id) => document.getElementById(id);
const form = byId("food-form");
const NUTRIENT_FIELDS = ["energy", "protein", "fat", "carbs"];
const ALL_FIELDS = ["name", ...NUTRIENT_FIELDS, "amount"];

let today = currentDay();
let shownDay = today; // the day page being looked at
let pickedFood = null; // the saved food being logged, or null for a new one
let timeWasPicked = false; // true once the owner changes the time
let alreadyLogged = false; // stops a double tap making two entries

function currentDay() {
  return dayOf(toLocalDateTime(new Date()));
}

// ---------- Moving between screens ----------

function showScreen(id) {
  for (const screen of document.querySelectorAll("main")) screen.hidden = screen.id !== id;
  window.scrollTo(0, 0);
}

// Adds a step to the browser history, so the phone's Back button
// returns to the day page and does not close the app.
function leaveDay() {
  if (shownDay === today) shownDay = today = currentDay();
  history.pushState({}, "");
}

function goBackToDay() {
  history.back(); // sets off "popstate" below
}

window.addEventListener("popstate", () => showDay(shownDay));

// ---------- The day page ----------

function showDay(day) {
  shownDay = day;
  showScreen("day-screen");
  byId("day-heading").textContent = formatDay(day);

  const data = loadOrExplain();
  byId("day-content").hidden = !data;
  if (!data) return;
  const entries = entriesForDay(data.entries, day);
  showStrip(data.entries);
  showTotals(totalOf(entries));
  byId("entry-list").replaceChildren(...entries.map(makeEntryRow));
  byId("empty-day").hidden = entries.length > 0;
}

function showStrip(entries) {
  const buttons = daysToShow(entries, today).map((day) => makeDayButton(day, entriesForDay(entries, day)));
  byId("day-strip").replaceChildren(...buttons);
  const shown = byId("day-strip").querySelector("[aria-current]");
  shown.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function makeDayButton(day, entries) {
  const { kcal } = totalOf(entries);
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", `${formatDay(day)}, ${formatWhole(kcal)} kcal`);
  if (day === shownDay) button.setAttribute("aria-current", "date");
  button.addEventListener("click", () => showDay(day));

  const ring = document.createElement("span");
  ring.className = "ring";
  ring.style.setProperty("--progress", progress(kcal, TARGETS.kcal));
  const number = document.createElement("b");
  number.textContent = Number(day.slice(8));
  ring.append(number);
  button.append(formatWeekday(day), ring);
  return button;
}

function showTotals(total) {
  const left = Math.round(TARGETS.kcal - total.kcal);
  byId("kcal-left").textContent = formatWhole(Math.abs(left));
  byId("kcal-left-label").textContent = left < 0 ? "kcal over" : "kcal left";
  byId("kcal-eaten").textContent = formatWhole(total.kcal);
  byId("kcal-target").textContent = formatWhole(TARGETS.kcal);

  for (const macro of ["protein", "fat", "carbs"]) {
    const box = byId(`${macro}-total`);
    box.querySelector("p").textContent = `${formatWhole(total[macro])} / ${TARGETS[macro]} g`;
    box.querySelector("i").style.width = `${progress(total[macro], TARGETS[macro]) * 100}%`;
  }
}

function makeEntryRow(entry) {
  const row = byId("entry-template").content.cloneNode(true);
  const values = valuesForAmount(entry.per100, entry.amount);
  row.querySelector(".entry-name").textContent = entry.foodName;
  row.querySelector(".entry-kcal").textContent = `${formatWhole(values.kcal)} kcal`;
  row.querySelector(".entry-details").textContent = `${timeOf(entry.eatenAt)}, ${entry.amount} ${entry.unit}`;
  row.querySelector(".entry-macros").textContent = describeMacros(values);
  return row;
}

function describeMacros({ protein, fat, carbs }) {
  return `${formatGrams(protein)}P ${formatGrams(fat)}F ${formatGrams(carbs)}C`;
}

// Returns the saved data, or shows a message and returns null if it is damaged.
function loadOrExplain() {
  try {
    const data = loadData();
    byId("message").hidden = true;
    return data;
  } catch {
    byId("message").hidden = false;
    return null;
  }
}

// ---------- Saved foods ----------

function openSearch() {
  if (!loadOrExplain()) return;
  leaveDay();
  byId("search-text").value = "";
  showFoods();
  showScreen("search-screen");
  byId("search-text").focus();
}

function showFoods() {
  const { foods } = loadData();
  const text = byId("search-text").value;
  const matches = searchFoods(foods, text);
  byId("food-list").replaceChildren(...matches.map(makeFoodButton));
  byId("no-foods").hidden = matches.length > 0;
  byId("no-foods").textContent = foods.length === 0 ? "No saved foods yet" : "No match";
}

function makeFoodButton(food) {
  const name = document.createElement("strong");
  name.textContent = food.name;
  const values = document.createElement("span");
  values.textContent = `${formatWhole(food.per100.kcal)} kcal, ${describeMacros(food.per100)} per 100 ${food.unit}`;

  const button = document.createElement("button");
  button.type = "button";
  button.append(name, values);
  button.addEventListener("click", () => openForm({ food }));

  const item = document.createElement("li");
  item.append(button);
  return item;
}

// ---------- Add food ----------

function openNewFood() {
  if (!loadOrExplain()) return;
  leaveDay();
  openForm();
}

function openForm({ food = null, name = "" } = {}) {
  form.reset();
  showErrors({});
  byId("form-error").hidden = true;
  timeWasPicked = false;
  alreadyLogged = false;
  form.elements.name.value = name;
  form.elements.energyUnit.value = loadData().energyUnit;
  form.elements.time.value = timeOf(toLocalDateTime(new Date()));
  byId("form-day").textContent = formatDay(shownDay);
  setPickedFood(food);
  showScreen("food-screen");
  const firstBox = food ? "amount" : name ? "energy" : "name";
  form.elements[firstBox].focus();
}

// Fills in and locks a saved food's values, or unlocks them for a new food.
function setPickedFood(food) {
  pickedFood = food;
  if (food) {
    form.elements.name.value = food.name;
    form.elements.unit.value = food.unit;
    form.elements.energyUnit.value = "kcal";
    form.elements.energy.value = formatWhole(food.per100.kcal);
    for (const field of ["protein", "fat", "carbs"]) {
      form.elements[field].value = formatGrams(food.per100[field]);
    }
  }
  for (const field of ["name", ...NUTRIENT_FIELDS]) form.elements[field].readOnly = Boolean(food);
  byId("unit-choice").disabled = Boolean(food);
  byId("energy-unit-choice").disabled = Boolean(food);
  updateLabels();
}

// Keeps the units and the worked-out numbers up to date while typing.
function updateLabels() {
  const typed = Object.fromEntries(new FormData(form));
  const unit = form.elements.unit.value; // read directly, because FormData skips locked choices
  byId("label-unit").textContent = unit;
  byId("amount-unit").textContent = unit === "g" ? "Grams" : "Millilitres";
  byId("time-label").textContent = shownDay === today && !timeWasPicked ? "Time (now)" : "Time";

  const energy = readNumber(typed.energy).value;
  const showKcal = typed.energyUnit === "kJ" && energy !== undefined;
  byId("kcal-result").textContent = showKcal ? `= ${formatWhole(kjToKcal(energy))} kcal` : "";

  const [protein, fat, carbs] = ["protein", "fat", "carbs"].map((field) => readNumber(typed[field]).value);
  const hasMacros = ![protein, fat, carbs].includes(undefined);
  byId("macro-result").textContent = hasMacros
    ? `These macros add up to about ${formatWhole(kcalFromMacros({ protein, fat, carbs }))} kcal`
    : "";

  showEntryResult(pickedFood?.per100 ?? readPer100(typed).per100, readAmount(typed.amount).value);
}

function showEntryResult(per100, amount) {
  const isReady = Boolean(per100 && amount);
  byId("entry-result").hidden = !isReady;
  if (!isReady) return;
  const values = valuesForAmount(per100, amount);
  byId("entry-kcal").textContent = formatWhole(values.kcal);
  byId("entry-macros").textContent = describeMacros(values);
}

function showErrors(errors) {
  for (const field of ALL_FIELDS) {
    byId(`${field}-error`).textContent = errors[field] ?? "";
    form.elements[field].setAttribute("aria-invalid", String(field in errors));
  }
  byId("use-saved").hidden = true;
  const firstWrong = ALL_FIELDS.find((field) => field in errors);
  if (firstWrong) form.elements[firstWrong].focus();
}

// Clears a box's red mark as soon as the owner starts correcting it.
function clearError(event) {
  const field = event.target.name;
  if (!ALL_FIELDS.includes(field)) return;
  byId(`${field}-error`).textContent = "";
  event.target.setAttribute("aria-invalid", "false");
  if (field === "name") byId("use-saved").hidden = true;
}

function readForm() {
  const typed = Object.fromEntries(new FormData(form));
  const { food, errors } = pickedFood ? { food: pickedFood, errors: {} } : readFood(typed);
  const amount = readAmount(typed.amount);
  if (amount.error) errors.amount = amount.error;
  return { typed, food, amount: amount.value, errors };
}

function logIt(event) {
  event.preventDefault();
  if (alreadyLogged) return;
  byId("form-error").hidden = true;

  try {
    const { typed, food, amount, errors } = readForm();
    const sameName = !pickedFood && findFoodByName(loadData().foods, typed.name);
    if (sameName) errors.name = "You already saved a food with this name";
    showErrors(errors);
    byId("use-saved").hidden = !sameName;
    if (Object.keys(errors).length > 0) return;

    const now = toLocalDateTime(new Date());
    const pickedTime = timeWasPicked ? typed.time : "";
    const eatenAt = chooseEatenAt({ day: shownDay, isToday: shownDay === today, pickedTime, now });
    if (pickedFood) logSavedFood(pickedFood, amount, eatenAt);
    else logNewFood(food, amount, eatenAt, typed.energyUnit);

    alreadyLogged = true;
    today = dayOf(now);
    shownDay = dayOf(eatenAt); // show the page the food landed on
    goBackToDay();
  } catch {
    byId("form-error").textContent = "Not saved. The phone's storage could not be used.";
    byId("form-error").hidden = false;
    window.scrollTo(0, 0);
  }
}

function useSavedFood() {
  const food = findFoodByName(loadData().foods, form.elements.name.value);
  if (!food) return;
  showErrors({});
  setPickedFood(food);
  form.elements.amount.focus();
}

// ---------- Connect the buttons ----------

byId("open-search").addEventListener("click", openSearch);
byId("open-new-food").addEventListener("click", openNewFood);
byId("search-text").addEventListener("input", showFoods);
byId("new-from-search").addEventListener("click", () => openForm({ name: byId("search-text").value.trim() }));
byId("use-saved").addEventListener("click", useSavedFood);
for (const button of document.querySelectorAll(".back")) button.addEventListener("click", goBackToDay);

form.elements.time.addEventListener("input", () => {
  timeWasPicked = form.elements.time.value !== "";
});
form.addEventListener("submit", logIt);
form.addEventListener("input", updateLabels);
form.addEventListener("input", clearError);

// If the app was left open overnight, move on to the new day.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || byId("day-screen").hidden || today === currentDay()) return;
  today = currentDay();
  showDay(today);
});

showDay(today);
