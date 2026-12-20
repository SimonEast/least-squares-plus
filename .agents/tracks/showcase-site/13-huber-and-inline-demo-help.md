# 13 — Sharpen Huber Card & Add Inline Demo-Specific Term Explanations

- **Status:** ready
- **Type:** docs
- **Review:** auto
- **Track:** showcase-site
- **Blocked by:** none
- **Created:** 2026-12-20

## Goal
Sharpen the existing **Huber** explanation in the global 6-card “Key ideas to know before you start” grid (matching `README.md`), and add crisp, 1-line inline explanations for demo-specific terms directly inside the calculator tabs where users encounter them — without bloating the clean 2×3 global grid.

## What to Build
1. **Sharpen Huber in Global 6 Cards (`docs/index.html` & `README.md`):**
   - Keep the 2×3 grid at exactly 6 cards.
   - In Card 03 (**L2 vs L1 vs Huber**), replace the terse *"Huber blends the two."* phrasing with one clear sentence explaining *how* it blends: treats small normal errors like **L2** (smooth averaging) and caps the pull of big outliers like **L1** once they pass the cutoff `k` (default `1.345`).
   - Mirror the same clear phrasing in `README.md` item 3 of the Key ideas list.
2. **Inline Demo-Specific Explanations (`docs/playground/shapes-curves-demos.js`, `docs/playground/surveying-demos.js`):**
   - **Line & Curve Fit:**
     - Brief inline note near the Polynomial degree slider: degree is the highest power of `x` (`2` = U-shape, `3` = S-curve, up to `6`), requires at least `degree + 1` distinct `x` points, and higher degrees can wiggle/overfit noisy data.
     - Brief inline note near the displayed equation: equations display highest-power-first (`ax³ + bx² + cx + d`), while the JS `coefficients` array returned by `fitPolynomial()` is ascending (`[c0, c1, c2, ...]`).
   - **Traverse & Network:**
     - Brief inline note for **misclosure** (how far the raw loop misses its target point before adjustment, in Easting, Northing, and straight-line distance).
     - Brief inline note for **D.MMSS** bearings (`45.3015` packs `45° 30′ 15″` into one number, converted with `dms()` on the way in and `toDms()` on the way out).
   - **Fenceline Fit:**
     - Brief inline note explaining **rigid fit** (shifts and rotates the shape as one solid piece without stretching edge lengths or changing corner angles).
3. **Sync Check (`docs/api.html` & `README.md`):**
   - Ensure `README.md` and `docs/api.html` stay consistent with the sharpened Huber wording and demo terminology (per `AGENTS.md` Documentation & Website Sync Mandate).
4. **Tests (`tests/`):**
   - Add concise assertions in `tests/site-dom-integration.test.ts` (or `tests/site-smoke.test.ts`) verifying:
     - The global concepts grid still has exactly 6 cards and Card 03 explains Huber's `k` (`1.345`) behavior.
     - Each inline demo hint renders cleanly in its matching calculator panel.
     - `README.md` contains the matching Huber `1.345` explanation.

## Global Constraints
- Zero `innerHTML` / `eval` / Node imports in `docs/`.
- Keep the tone friendly, concise, and everyday English (no jargon dumps; never write `"Plain English"`).
- Do not change any solver math or public APIs.

## Acceptance Criteria
- [ ] Global “Key ideas” grid remains exactly 6 cards, and Huber's L2-for-small / L1-beyond-`k` (`1.345`) behavior is explained in both `docs/index.html` and `README.md`.
- [ ] Inline 1-line explanations appear inside **Line & Curve Fit** (polynomial degree + coefficients order), **Traverse & Network** (misclosure + D.MMSS), and **Fenceline Fit** (rigid fit).
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
