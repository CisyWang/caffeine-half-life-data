# Caffeine Half-Life Data & Decay Formula

Open dataset of representative beverage caffeine amounts (`mg`) and zero-dependency first-order decay helpers behind **[CaffCutoff](https://caffcutoff.com)** — a free, privacy-first browser calculator for estimating caffeine clearance and bedtime cutoff times.

- **Live calculator**: https://caffcutoff.com
- **Slow metabolizer self-check**: https://caffcutoff.com/am-i-a-slow-metabolizer/
- **Full interactive content chart**: https://caffcutoff.com/caffeine-content-chart/
- **Sources & methodology**: https://caffcutoff.com/sources/

---

## What is included

| File | Description |
|---|---|
| [`data/drinks.json`](./data/drinks.json) | 28 beverage/source rows with min/max/midpoint mg, basis grading, 8 calculator presets, and fast/average/slow metabolism presets |
| [`data/drinks.csv`](./data/drinks.csv) | Flat CSV mirror of the 28-item caffeine table for spreadsheets, R, or Python |
| [`src/decay.mjs`](./src/decay.mjs) | Zero-dependency ES module implementing first-order half-life decay, threshold timing, and bedtime cutoff solving |

---

## Basis grading

Not every caffeine number carries the same precision, so each row in [`data/drinks.json`](./data/drinks.json) and [`data/drinks.csv`](./data/drinks.csv) includes a `basis` tag:

- **`Label`** — Printed on a product or published by a manufacturer (tablets, energy drinks, pre-workout scoops).
- **`USDA`** / **`USDA, scaled`** — Reference value from USDA FoodData Central for a generic preparation.
- **`Estimate`** — No standard recipe exists and published measurements vary widely (e.g., café cold brew, matcha), so `mgMin`–`mgMax` is reported as a range instead of false precision.

### Common items preview

| Source | Serving | Caffeine | Basis |
|---|---|---|---|
| Cold brew coffee | 16 fl oz / 473 ml | 200–350 mg | Estimate |
| Energy drink, large can | 16 fl oz / 473 ml | 160–300 mg | Label |
| Pre-workout powder | 1 scoop | 150–300 mg | Label |
| Brewed coffee, café cup | 12 fl oz / 355 ml | 145 mg | USDA, scaled |
| Espresso, double shot | 2 fl oz / 60 ml | 125 mg | USDA, scaled |
| Brewed coffee | 8 fl oz / 240 ml | 95 mg | USDA |
| Energy drink, can | 8.4 fl oz / 250 ml | 80 mg | Label |
| Black tea | 8 fl oz / 240 ml | 47 mg | USDA |
| Matcha, whisked | 1 tsp / ~1 g powder | 30–40 mg | Estimate |
| Green tea | 8 fl oz / 240 ml | 28 mg | USDA |
| Decaf coffee | 8 fl oz / 240 ml | 2–5 mg | USDA |

*(See [`data/drinks.csv`](./data/drinks.csv) for all 28 rows.)*

---

## Decay formula & usage

For an initial dose $D$ (mg), elapsed time $t$ (hours), and half-life $h$ (hours, default `5` with `4` fast and `7` slow presets):

$$R(t) = D \times \left(\frac{1}{2}\right)^{t / h}$$

### JavaScript (Node / ESM)

```js
import {
  remainingCaffeine,
  totalRemainingAt,
  hoursUntilThreshold,
  latestCutoffHoursBeforeBed,
  buildHourlyDecayTable,
} from "./src/decay.mjs";

// 95 mg coffee after 5 hours at a 5-hour half-life -> 47.5 mg
console.log(remainingCaffeine(95, 5, 5));

// Hours before bedtime to have a 100 mg drink if 0 mg remains and bedtime target is 25 mg -> 10 hours
console.log(latestCutoffHoursBeforeBed(0, 100, 25, 5));

// Hour-by-hour decay table for a 150 mg pre-workout
console.table(buildHourlyDecayTable(150, 5));
```

### Python

```python
import csv
import math

def remaining_caffeine(dose_mg: float, elapsed_hours: float, half_life_hours: float = 5.0) -> float:
    if dose_mg <= 0 or elapsed_hours < 0:
        return 0.0
    return dose_mg * (0.5 ** (elapsed_hours / half_life_hours))

def hours_until_threshold(current_mg: float, target_mg: float = 5.0, half_life_hours: float = 5.0) -> float:
    if current_mg <= target_mg:
        return 0.0
    return half_life_hours * math.log2(current_mg / target_mg)

with open("data/drinks.csv", newline="", encoding="utf-8") as f:
    drinks = list(csv.DictReader(f))
print(f"Loaded {len(drinks)} drinks")
```

---

## Embeddable bedtime widget

You can embed CaffCutoff's compact bedtime calculator on any static site or blog (no cookies, no API key):

```html
<iframe
  src="https://caffcutoff.com/embed/"
  title="Caffeine left at bedtime calculator"
  width="100%"
  height="430"
  style="border:0;max-width:560px"
  loading="lazy"
></iframe>
```

---

## Public references & disclaimer

- **EFSA (2015)** — *Scientific Opinion on the Safety of Caffeine* (`doi:10.2903/j.efsa.2015.4102`)
- **USDA FoodData Central** — Generic coffee, tea, and chocolate reference values (`https://fdc.nal.usda.gov/`)
- **U.S. FDA** — *Spilling the Beans: How Much Caffeine is Too Much?* (`400 mg/day` healthy adult context)
- **Institute of Medicine** — *Pharmacology of Caffeine* (`NBK223808`)

> **Disclaimer**: All figures and formulas in this repository are planning and educational estimates only. They are not medical advice, a diagnosis, or a guarantee of sleep quality. Individual clearance varies with genetics, pregnancy, smoking, liver function, and medications.
