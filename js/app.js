// The screens: what is shown, and what each button does.
// The maths lives in calculations.js and the saving in storage.js.

import {
  dayOf, entriesForDay, findFoodByName, formatDay, formatGrams, formatKcal,
  kjToKcal, readAmount, readFood, readNumber, searchFoods, timeOf,
  toLocalDateTime, valuesForAmount,
} from "./calculations.js";
import { loadData, logNewFood, logSavedFood } from "./storage.js";

const byId = (id) => document.getElementById(id);
const form = byId("food-form");
const NUTRIENT_FIELDS = ["energy", "protein", "fat", "carbs"];
const ALL_FIELDS = ["name", ...NUTRIENT_FIELDS, "amount"];

let pickedFood = null; // the saved food being logged, or null for a new one
let timeWasPicked = false; // true once the owner changes "When"
let alreadyLogged = false; // stops a double tap making two entries

// ---------- Moving between screens ----------

function showScreen(id) {
  for (const screen of document.querySelectorAll("main")) screen.hidden = screen.id !== id;
  window.scrollTo(0, 0);
}

// Adds a step to the browser history, so the phone's Back button
// returns to Today and does not close the app.
function leaveToday() {
  hideMessage();
  history.pushState({}, "");
}

function goBackToToday() {
  history.back(); // sets off "popstate" below
}

window.addEventListener("popstate", showToday);

// ---------- Today ----------

function showToday() {
  showScreen("today-screen");
  const today = dayOf(toLocalDateTime(new Date()));
  byId("today-heading").textContent = formatDay(today);

  const data = loadOrExplain();
  if (!data) return;
  const entries = entriesForDay(data.entries, today);
  byId("entry-list").replaceChildren(...entries.map(makeEntryCard));
  byId("empty-day").hidden = entries.length > 0;
}

function makeEntryCard(entry) {
  const card = byId("entry-template").content.cloneNode(true);
  const values = valuesForAmount(entry.per100, entry.amount);
  card.querySelector(".entry-time").textContent = timeOf(entry.eatenAt);
  card.querySelector(".entry-name").textContent = entry.foodName;
  card.querySelector(".entry-values").textContent =
    `${describeValues(values)} • ${entry.amount} ${entry.unit}`;
  return card;
}

function describeValues({ kcal, protein, fat, carbs }) {
  return `${formatKcal(kcal)} kcal  ${formatGrams(protein)}P ${formatGrams(fat)}F ${formatGrams(carbs)}C`;
}

function showMessage(text, isBad = false) {
  const message = byId("message");
  message.textContent = text;
  message.classList.toggle("bad", isBad);
  message.hidden = false;
}

function hideMessage() {
  byId("message").hidden = true;
}

function loadOrExplain() {
  try {
    return loadData();
  } catch {
    showMessage("Your saved data can't be read. Nothing has been changed or deleted.", true);
    return null;
  }
}

// ---------- Saved foods ----------

function openSearch() {
  if (!loadOrExplain()) return;
  leaveToday();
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
  values.textContent = `${describeValues(food.per100)} per 100 ${food.unit}`;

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
  leaveToday();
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
  form.elements.when.value = toLocalDateTime(new Date());
  byId("when-hint").hidden = false;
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
    form.elements.energy.value = formatKcal(food.per100.kcal);
    for (const field of ["protein", "fat", "carbs"]) {
      form.elements[field].value = formatGrams(food.per100[field]);
    }
  }
  for (const field of ["name", ...NUTRIENT_FIELDS]) form.elements[field].readOnly = Boolean(food);
  byId("unit-choice").disabled = Boolean(food);
  byId("energy-unit-choice").disabled = Boolean(food);
  updateLabels();
}

function updateLabels() {
  byId("amount-unit").textContent = form.elements.unit.value;
  const { value } = readNumber(form.elements.energy.value);
  const showResult = form.elements.energyUnit.value === "kJ" && value !== undefined;
  byId("kcal-result").textContent = showResult ? `= ${formatKcal(kjToKcal(value))} kcal` : "";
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
    const eatenAt = timeWasPicked && typed.when ? typed.when : now;
    if (pickedFood) logSavedFood(pickedFood, amount, eatenAt);
    else logNewFood(food, amount, eatenAt, typed.energyUnit);

    alreadyLogged = true;
    if (dayOf(eatenAt) !== dayOf(now)) showMessage(`${food.name} logged to ${formatDay(dayOf(eatenAt))}`);
    goBackToToday();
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
for (const button of document.querySelectorAll(".cancel")) button.addEventListener("click", goBackToToday);

form.addEventListener("submit", logIt);
form.addEventListener("input", updateLabels);
form.addEventListener("input", clearError);
form.elements.when.addEventListener("input", () => {
  timeWasPicked = form.elements.when.value !== "";
  byId("when-hint").hidden = timeWasPicked;
});

// If the app was left open overnight, move on to the new day.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !byId("today-screen").hidden) showToday();
});

showToday();
