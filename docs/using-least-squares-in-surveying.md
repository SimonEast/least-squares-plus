---
title: Using Least Squares in Surveying — Least Squares Plus
description: A clear, low-maths introduction to using weighted least squares (L2) and blunder-resistant L1/Huber adjustments for surveying traverses, multi-loop networks, and fencelines.
---

# Using Least Squares in Surveying

Field measurements never close to exact zero. Least squares shares the small leftover disagreement fairly across every bearing and distance — and lets you spot a single bad reading before it spoils the plan.

## Why field work rarely closes to zero {#why-close-fails}

No total station, tape, or GPS receiver produces exact numbers. Heat, tape tension, prism centering, and slight atmospheric shimmer nudge every reading by a few millimetres or seconds of arc.

Walk a closed loop around a block and return to your starting peg. Add up the easting and northing steps and you will almost always miss the peg by a tiny gap. That gap is called [**Misclosure**](./learn-surveying.html#traverse-misclosure).

Old-school Bowditch or transit rules split that gap with a fixed recipe on a single loop. Least squares handles single loops, multi-loop blocks with cross-ties, mixed bearing-only or distance-only legs, and known plan marks — all with one consistent rule.

## How weighted least squares shares the tweak {#how-it-works}

Think of every field reading as a **Measurement** attached to a spring. The spring stiffness comes from its [**Tolerance**](./learn-core.html#tolerance) — the wiggle room you expect from the instrument used to take that reading.

- **Tighter Tolerance (smaller number):** A stiff spring. Trusted steel tape or total-station readings barely move.
- **Looser Tolerance (larger number):** A softer spring. Rougher paced or hand-tape readings absorb more of the adjustment.
- **Tolerance `0`:** Locked exact. A certified benchmark or known title mark stays fixed while the rest adjusts around it.

The correction applied to each reading is its [**Residual**](./learn-core.html#residual) (`adjusted - observed`). The solver finds the single set of adjusted coordinates where the total weighted disagreement score is as small as possible.

::: details Textbook terms you might recognize
Surveying textbooks sometimes use slightly different names for the same ideas:

- A **Measurement** is sometimes called an *observation*.
- A **Bearing** is sometimes called an *azimuth*.
- A **Fixed Point** is sometimes called a *control point*.

This site uses **Measurement**, **Bearing**, and **Fixed Point** consistently everywhere. See [2. Core Concepts](./learn-core.html) for the full list.
:::

## Spotting typos and bumped pegs (L2 vs L1 vs Huber) {#blunders}

Standard [**L2 (Least Squares)**](./learn-loss.html#l2) is ideal once your field data is clean. It spreads small random errors smoothly across every reading.

Its weak spot is a gross blunder — such as a transposed digit or a disturbed peg. One big mistake pulls L2 toward itself and smears the error across good readings. Switch to [**L1**](./learn-loss.html#l1) or [**Huber**](./learn-loss.html#huber) while checking raw field notes: good readings lock onto the true shape, and the bad leg or peg jumps out with a large **Residual**.

Once you check or fix the blunder, switch back to **L2** for the final adjustment. [Why L2 beats L1 on clean data](./learn-loss.html#why-l2-beats-l1) explains why.

## Common surveying jobs in Least Squares Plus {#common-jobs}

| Surveying job | Library export | Where to learn more |
| --- | --- | --- |
| Close a single loop or open chain between two marks | [`adjustTraverse`](./api.html#adjustTraverse) | [5. Surveying Adjustments](./learn-surveying.html#traverse-misclosure) · [Traverse Case Study](./guide-cases.html#case-traverse) |
| Balance a multi-loop block with cross-ties or mixed legs | [`adjustNetwork`](./api.html#adjustNetwork) | [Multi-loop Networks](./learn-surveying.html#networks) |
| Convert `D.MMSS` plan bearings to decimal degrees | [`dms`](./api.html#dms), [`toDms`](./api.html#toDms) | [Bearings & D.MMSS](./learn-surveying.html#bearings-and-dms) |
| Align measured fence corners onto a title plan without stretching | [`fitPolygon`](./api.html#fitPolygon) | [6. Triangles & Rigid Fit](./learn-shapes.html#rigid-fit) |
| Square up a 3–4–5 building corner | [`adjustRightTriangle`](./api.html#adjustRightTriangle) | [Cleaning up a right triangle](./learn-shapes.html#right-triangles) |

## Where to go next {#where-next}

- **Try it in your browser right now:** Open the [Calculators Playground](./index.html#playground), paste rows from Excel (tabs, commas, or spaces all work), and inspect the plan plot and residuals live.
- **New to least squares?** Start with [1. Why Measurements Disagree](./learn-why.html) and [2. Core Concepts](./learn-core.html).
- **Bringing spreadsheet data?** Follow [Cleaning Up Excel Data](./guide-excel.html) for column layouts, `D.MMSS` checks, and exporting results back to Excel.
