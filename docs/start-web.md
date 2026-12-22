---
title: "Quick Start: Online Calculators — Least Squares Plus"
description: "Use the browser calculators with zero install: pick a tab, paste rows from Excel, read residuals, switch L2/L1/Huber, and copy working code."
---

# Quick Start: Online Calculators

Adjust your first set of **Measurements** in the browser in under two minutes. Nothing needs to be installed, and your data never leaves your computer.

## Step 1: Open the right calculator tab {#pick-a-tab}

Go to the [Calculators Playground](./index.html#playground) and choose the tab that matches your job:

| Calculator tab | Use it for | Matching library export |
| --- | --- | --- |
| **Line & Curve Fit** | Fitting a straight line or curve through X/Y rows | [`fitLinear`](./api.html#fitLinear), [`fitLinearL1`](./api.html#fitLinearL1), [`fitPolynomial`](./api.html#fitPolynomial) |
| **Traverse** | Closing a single loop of **Legs** back onto a **Fixed Point** | [`adjustTraverse`](./api.html#adjustTraverse) |
| **Network** | Balancing multi-loop blocks with cross-ties | [`adjustNetwork`](./api.html#adjustNetwork) |
| **Fenceline Fit** | Aligning measured corners onto target corners without stretching | [`fitPolygon`](./api.html#fitPolygon) |
| **Right Triangle** | Making three sides of a right-angle triangle agree | [`adjustRightTriangle`](./api.html#adjustRightTriangle) |
| **Formula Examples** | Checking any custom relationship between numbers | [`adjust`](./api.html#adjust) |

## Step 2: Type values or paste from Excel {#enter-data}

Every calculator opens with a small sample already loaded. Edit any number in place to see the adjusted values update straight away.

For multi-row tables such as X/Y data or **Traverse** **Legs**, copy your cells straight out of Excel or Google Sheets and paste them into the table. **Commas or spaces work just as well as tabs** — you do not need a Tab key on a phone or desktop, and you can even mix tab-separated rows with a typed comma or space row at the bottom.

If a value is known in advance and must not move, set its [**Tolerance**](./learn-core.html#tolerance) to `0` (see [Locking a Measurement](./learn-core.html#locking)).

## Step 3: Read the Residuals {#read-residuals}

Each row shows its [**Residual**](./learn-core.html#residual): the correction added to your original number (`adjusted - observed`). Small residuals mean your **Measurements** already agree closely. One huge residual flags a likely typo or bad reading.

## Step 4: Switch loss modes if a typo is present {#switch-loss}

When the calculator offers a loss picker, try switching between:

- **L2 (Least Squares)** — spreads small random noise smoothly across all rows. See [L2 in Learn 3](./learn-loss.html#l2).
- **L1 (Least Absolute Error)** — ignores a single big typo so good rows stay put. See [L1 in Learn 3](./learn-loss.html#l1).
- **Huber** — blends both, treating small misses like L2 and capping big misses like L1. See [Huber in Learn 3](./learn-loss.html#huber).

## Step 5: Tap *Show code* when you want a script {#show-code}

Once the numbers look right, expand **Show code** inside the calculator to copy a ready-to-run JavaScript snippet containing your exact inputs. Continue to [Quick Start: First Script](./start-code.html) to run that file on your computer — no prior coding experience needed.

::: tip Working mostly in spreadsheets?
See [Cleaning Up Excel Data](./guide-excel.html) for a quick copy-paste workflow, or browse [Real-World Case Studies](./guide-cases.html) to see worked examples from surveying and lab work.
:::
