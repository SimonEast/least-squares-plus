---
title: "Guide: Cleaning Up Excel Data (and Moving to Code) — Least Squares Plus"
description: Step-by-step guide to pasting Excel rows into the browser calculators, locking known values, handling D.MMSS bearings, spotting blunders by sorting Residuals, and graduating to Node.js.
---

# Cleaning Up Excel Data (and Moving to Code)

Paste raw rows straight from Excel or Google Sheets into the browser calculators, catch typos with **Residuals**, and export clean numbers back to your sheet. When you repeat the job each week, graduate to a tiny Node.js script.

**What this assumes:** [2. Core Concepts](./learn-core.html) (**Measurement**, **Tolerance**, **Residual**, locking with `0`), [3. L2 vs L1 vs Huber](./learn-loss.html), and — if you work with angles — [D.MMSS and decimal Bearings](./learn-surveying.html#bearings-and-dms).

## Step 1: Prepare clean tab-separated columns {#prepare-columns}

Highlight only the number columns you need inside Excel or Google Sheets. Leave out header text, blank spacer rows, units (like `m` or `°`), and thousands commas.

| Calculator tab | Column order to copy | Notes |
| --- | --- | --- |
| **Line & Curve Fit** | `x`, `y`, `Tolerance` (optional) | One data point per row. Leave `Tolerance` blank to default to `1`. |
| **Traverse** | `Bearing`, `Distance`, `Bearing Tolerance` (optional), `Distance Tolerance` (optional) | One **Leg** per row in order around the loop. Both tolerances default to `0.01`. |
| **Network** | **Fixed Points:** `Station`, `East`, `North`<br>**Legs:** `From`, `To`, `Bearing` (optional), `Distance` (optional), `Bearing Tolerance` (optional), `Distance Tolerance` (optional) | Two separate paste boxes. Each **Leg** needs a **Bearing**, a distance, or both. Use exact **Station** names matching your **Fixed Points**. |
| **Fenceline Fit** | `Label`, `Measured East`, `Measured North`, `Target East`, `Target North`, `Tolerance` (optional) | One paired corner per row (6 columns). Leave `Tolerance` blank to default to `1`. |

When you copy cells from Excel, the clipboard uses a tab character between columns and a newline between rows. That format pastes directly into the calculator tables without any retyping.

**Commas or spaces work just as well as tabs** — no Tab key needed on iPhone or desktop. You can even paste tab-separated rows from Excel and type an extra comma- or space-separated row at the bottom; each line is parsed cleanly on its own.

## Step 2: Paste into the online calculator {#paste-into-calculator}

1. Open the [Calculators Playground](./index.html#playground).
2. Pick the matching tab (see [Step 1 of the Web Quick Start](./start-web.html#pick-a-tab)).
3. Click inside the paste box or first data cell and press `Ctrl+V` (`Cmd+V` on Mac).
4. Check that the row count matches your spreadsheet and no cell shows a blank-input warning.

Measured the same thing twice? Check [When you can enter a Measurement twice](./learn-core.html#duplicates) before pasting duplicate rows into a calculator.

## Step 3: Check `D.MMSS` vs decimal Bearings {#dms-vs-decimal}

Survey plans often store angles in [**D.MMSS**](./learn-surveying.html#bearings-and-dms) format where `45.3015` means 45° 30' 15".

- **In the browser calculators:** **Traverse** and **Network** default to **`D.MMSS` (`45.3015`)** natively, with a toggle to switch to decimal degrees (`45.5042`). You can paste `D.MMSS` straight from Excel without converting it first.
- **In JavaScript/TypeScript code:** [`dms()`](./api.html#dms) and [`toDms()`](./api.html#toDms) are only needed when writing JavaScript/TypeScript code. Library functions expect decimal **Bearings** from `0` to `360` clockwise from North.
- Do not mix both formats in the same column. A value like `45.75` throws an error in [`dms()`](./api.html#dms) because minutes cannot be `75`.

## Step 4: Lock trusted rows with Tolerance `0` {#lock-rows}

Suppose one row comes from a certified benchmark, a calibrated lab weight, or a peg you already checked twice. Set its [**Tolerance**](./learn-core.html#locking) cell to `0`. The solver holds that value exact and pushes any needed adjustment into the unlocked rows.

In a **Traverse** or **Network**, toggle `lockBearings` on when you trust your angles and only want distances to adjust. See [Locking all Bearings](./learn-surveying.html#lock-bearings).

## Step 5: Spot blunders by sorting Residuals {#spot-blunders}

Copy the adjusted table back into Excel (or inspect the results column in the browser) and paste it next to your original rows. Every row has a [**Residual**](./learn-core.html#residual) equal to `adjusted - observed` (or `fitted - target`).

1. Add a helper column in Excel: `=ABS(Residual)`.
2. Sort that column from largest to smallest.
3. Look at the top row. If every other row is tiny and one row jumps far out of line, check that row in your field book for a transposed digit or decimal-point typo.

To keep one typo from dragging the other rows while you inspect it, switch the loss mode from [**L2**](./learn-loss.html#l2) to [**Huber**](./learn-loss.html#huber) or [**L1**](./learn-loss.html#l1). With **L1**, the good rows stay tight and the bad row stands out with an even larger **Residual**.

## Step 6: Graduate to a repeatable Node.js script {#graduate-to-code}

The browser calculator is fast for one-off checks. Switch to a Node.js script when you:

- Run the same adjustment every week or across dozens of sheets.
- Want an exact, versioned record of the inputs and options used for a report.
- Need custom formulas beyond the calculator tabs.

Inside any calculator, expand **Show code** and copy the snippet. Save it as `adjust.mjs` following [Quick Start: First Script](./start-code.html#save-script). Here is a complete example that reads tab-separated rows straight from a pasted string and prints clean tab-separated results ready to paste back into Excel:

```js
import { adjustTraverse, dms, toDms } from 'least-squares-plus';

// Tab-separated columns copied from Excel: bearing(D.MMSS)  distance
const pasted = `
0.0000\t100.02
90.0000\t100.01
180.0000\t99.99
270.0000\t100.00
`.trim();

const legs = pasted.split('\n').map((line) => {
  const [bearingText, distanceText] = line.split('\t');
  return {
    bearing: dms(Number(bearingText)),
    distance: Number(distanceText),
  };
});

const result = adjustTraverse(legs, {
  startPoint: { east: 1000, north: 2000 },
  distanceScaling: 'proportional',
});

console.log('AdjBearing(D.MMSS)\tAdjDist\tResDist');
for (const leg of result.legs) {
  console.log(
    [
      toDms(leg.bearing.adjusted, 1),
      leg.distance.adjusted.toFixed(4),
      leg.distance.residual.toFixed(4),
    ].join('\t'),
  );
}
```

Run `node adjust.mjs` in your terminal. Copy the printed lines straight back into Excel. For four full worked scripts across surveying, lab calibration, and everyday data, continue to [Real-World Case Studies](./guide-cases.html).
