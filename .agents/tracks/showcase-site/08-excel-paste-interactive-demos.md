# 08 — Live Paste-from-Excel Interactive Browser Demos

- **Status:** open
- **Type:** feature
- **Review:** gate
- **Track:** showcase-site
- **Blocked by:** 7
- **Created:** 2026-12-20

## Goal
Add live, interactive calculators to the showcase website where surveyors and developers can paste tabular data directly from Excel (TSV/CSV — e.g., bearings in `D.MMSS`, distances, tolerances, or fenceline coordinates) and see the least-squares / L1 adjustments, residuals, and misclosure computed instantly right on the page in the browser.

## Notes
- Logged from CEO idea on 2026-12-20.
- Runs 100% client-side in the browser using `least-squares-plus` (no backend required).
- Include copy-back-to-Excel output (TSV) and a quick toggle for `L2` vs `L1`, `lockBearings`, and `absolute` vs `proportional` distance scaling.
