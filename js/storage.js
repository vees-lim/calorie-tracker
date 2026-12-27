// Saves and loads everything the app remembers.
// It uses localStorage: a small text store that Chrome keeps on the phone.

const STORAGE_KEY = "calorie-tracker-v1";

function emptyData() {
  return { version: 1, foods: [], entries: [], energyUnit: "kJ" };
}

// Throws an error if the saved text is damaged, so it is never
// mistaken for an empty log and overwritten.
export function loadData() {
  const text = localStorage.getItem(STORAGE_KEY);
  if (text === null) return emptyData();

  const data = JSON.parse(text);
  if (!Array.isArray(data?.foods) || !Array.isArray(data?.entries)) {
    throw new Error("Saved data is damaged");
  }
  return data;
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Logs a food that is already saved.
export function logSavedFood(food, amount, eatenAt) {
  const data = loadData();
  data.entries.push(makeEntry(food, amount, eatenAt));
  saveData(data);
}

// Saves a new food and logs it in one go, so one can't be saved without the other.
export function logNewFood(typedFood, amount, eatenAt, energyUnit) {
  const data = loadData();
  const food = { id: crypto.randomUUID(), barcode: null, source: "typed", ...typedFood };
  data.foods.push(food);
  data.entries.push(makeEntry(food, amount, eatenAt));
  data.energyUnit = energyUnit;
  saveData(data);
}

// The entry gets its own copy of the values ({ ...food.per100 }),
// so editing the food later won't change what was logged.
function makeEntry(food, amount, eatenAt) {
  return {
    id: crypto.randomUUID(),
    foodId: food.id,
    foodName: food.name,
    amount,
    unit: food.unit,
    eatenAt,
    per100: { ...food.per100 },
  };
}
