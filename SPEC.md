# Calorie tracker: version 1

**Goal:** log every meal in this app for 14 days in a row, on an Android phone in Chrome.

**User:** one person who logs each food before or as they eat it, and scans barcodes more than anything else.

**Hosting:** GitHub Pages, added to the phone's home screen. No account and no server. Data stays on the phone.

## Build order

| Step | Feature | Done when |
|---|---|---|
| 1A.1 | Add a food by hand and log it | An entry shows on Today with the right macros |
| 1A.2 | Today: totals, edit, delete, other days | A full day can be logged and corrected |
| 1A.3 | Settings: targets, backup, restore | A backup restores everything after the data is cleared |
| 1A.4 | Put online, add to home screen, open offline | It opens on the phone in flight mode |
| 1B.1 | Barcode scan and lookup | A known product fills in its values |
| 1B.2 | Barcode not found | Values typed once are found on the next scan |
| 1B.3 | Pantry test | 10 real items scanned and the results written down |

## Screens

```
TODAY   Sun 27 Dec              < >
kcal 0/1816  P 0/156  F 0/60  C 0/161
------------------------------------
12:42  Pork mince            200 g
       262 kcal  42P 10F 2C
------------------------------------
      [Scan]        [+ Add food]

ADD FOOD
Saved foods  [search______]
or new:  Name [______]
Per 100 [g|ml]  kcal __ P __ F __ C __
Amount [___]    Time [now]
[Log it]

SCAN
found      -> check values -> amount -> Log it
not found  -> type values from the label
              saved with that barcode

SETTINGS
Targets  kcal __  P __  F __  C __
[Back up to file]  [Restore from file]
```

## Data

- **Food:** id, name, barcode (optional), unit (g or ml), kcal, protein, fat and carbs per 100, source (typed or Open Food Facts).
- **Log entry:** id, food id, food name, amount, unit, date and time, and its own copy of the per-100 values.
- **Targets:** kcal, protein, fat, carbs. Starting values: 1816, 156, 60, 161.

## Rules

- Entry value = per-100 value x amount / 100. Store full precision and round only on screen.
- Time is stamped when the entry is saved, not when the form opens. The owner can change it.
- A day runs from midnight to midnight in the phone's local time, never UTC.
- Editing a saved food does not change past entries.
- Protein, fat, carbs, kcal, name and amount are required. Zero is allowed for nutrients. Blank is not treated as zero.
- Restore shows what is in the file and asks before replacing current data.

## Barcode lookup

- Check saved foods first, then Open Food Facts. Its data is free and needs no key. Read its current API documentation before writing the code.
- Use Chrome's built-in barcode detection if the phone supports it, and a library if not. Explain the choice.
- If only kJ is given, kcal = kJ / 4.184.
- If any macro is missing, leave the field blank and highlight it. Never fill in a guess.
- Always show the values for checking before the first save, because the database is crowd-sourced.
- Credit Open Food Facts in Settings, as its licence requires.

## Test checklist

**Sample foods, per 100 g**

| Food | kcal | P | F | C |
|---|---|---|---|---|
| Pork mince | 131 | 21 | 5 | 1 |
| Sourdough, honey and oat | 275 | 9 | 1 | 53 |

**Expected result:** 200 g pork mince plus 80 g sourdough

| | kcal | P | F | C |
|---|---|---|---|---|
| Pork mince 200 g | 262 | 42 | 10 | 2 |
| Sourdough 80 g | 220 | 7.2 | 0.8 | 42.4 |
| **Total** | **482** | **49.2** | **10.8** | **44.4** |

**Step 1A cases**

- [ ] Empty day
- [ ] Day over target
- [ ] Entries at 23:59 and 00:01 land on the right days
- [ ] Edit the amount, time and date of an old entry
- [ ] Decimal amounts, blank fields, zero and negative numbers
- [ ] Editing a saved food leaves past entries unchanged
- [ ] Close and reopen the app: nothing is lost
- [ ] Back up, clear, restore: everything returns
- [ ] Restore a wrong or damaged file: current data is untouched

**Step 1B cases**

- [ ] Product found with all values
- [ ] Product found with macros missing
- [ ] Product with kJ only
- [ ] Barcode not found, then scanned again after saving
- [ ] Same item scanned twice makes two entries but one saved food
- [ ] No internet: saved foods still work, new ones can be typed
- [ ] Camera permission refused: barcode can be typed

## Not in version 1

- Version 2: photograph the label to fill in the values
- Version 3: search foods without a barcode, raw or cooked
- Version 4: recipes

Do not build these early. Mention it if a version 1 choice would make one of them hard to add.
