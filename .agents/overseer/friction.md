# Friction & Efficiency Backlog — least-squares-plus

> Bootstrapped 2026-12-20; refreshed during the 2026-12-20 coding-round retro after Tickets `01`–`12` and `v0.1.0` launch.

## Resolved
- ~~`package.json` missing `vitest` / `tsconfig.json` / build tooling~~ *(resolved in Ticket `02`, 2026-12-20)*
- ~~`list-issues` missing `.agents/tracks/` folder~~ *(resolved in Ticket `01`, 2026-12-20)*
- ~~SVG XML quote bug (`'Segoe UI'` breaking XML 1.0 parsing in `DOMParser`)~~ *(fixed in `docs/playground/svg-plots.js`; hardened with `happy-dom` `<parsererror>` checks + strict XML parsing rule in shared `testing.md`, 2026-12-20)*
- ~~`[hidden]` elements overridden by author CSS (`display: flex/grid`)~~ *(fixed globally with `[hidden] { display: none !important; }` in `docs/styles.css`, 2026-12-20)*
- ~~npm release `0.0.0-stage` stub & name-similarity clash gotchas~~ *(captured in shared `skills/npm-release/SKILL.md`, 2026-12-20)*

## Tooling / Scripts / MCPs
- **2026-12-20 — Headless Chrome blocked in cloud sandbox:** Chromium managed policy blocks `localhost`, `127.0.0.1`, `0.0.0.0`, and `file:///home/...`, and headless Chrome can hang on DBus/zygote. Keep using `happy-dom` + strict XML 1.0 parsing for fast CI checks; defer real-browser visual checks (Playwright/Puppeteer) until a non-blocked environment is available.
- **2026-12-20 — System Node vs Node 22:** System `/usr/bin/node` is `v18.20.4`; always prepend `export PATH="/home/spark/.local/node22/bin:$PATH"` in subagent prompts and shell calls.
- **2026-12-20 — Fresh worktrees lack `node_modules/`:** Symlink `node_modules` from the main clone (or run `npm ci`) when spinning up isolated ticket worktrees so Vitest and `tsc` work immediately.
- **2026-12-20 — Live DOM visual smoke checks (manual):** CSS layout edge cases (like mobile header left padding at `<600px`) and `navigator.clipboard` feedback aren't exercised by `happy-dom` computed layout; include quick manual checks in `## Steps to verify`.

## Skills / Docs / `AGENTS.md`
- **2026-12-20 — Verification Batching Policy active (this repo only):** Added to `AGENTS.md` — always run 1 ticket per fresh `/verify-simon` pass for math-related tickets; small, low-blast-radius tickets may be batched 2–3 at a time.
- **2026-12-20 — Documentation & Website Sync Mandate active:** Added to `AGENTS.md` — update `README.md`, `docs/index.html`, and `docs/api.html` together whenever public APIs/options/concepts/examples change.

## Codebase Refactors
- **2026-12-20 — Pure snippet generator unit tests:** Add a dedicated unit test matrix in `tests/` calling each snippet builder in `docs/playground/code-snippet.js` directly (including string escaping for station names with quotes in `buildNetworkSnippet`).
- **2026-12-20 — Polynomial `loss` selector:** Expose a `loss` (`l2`/`l1`/`huber`) selector on **Line & Curve Fit** polynomial mode so users can compare robust curve fits in the UI.
- **2026-12-20 — `inputLegs` return pattern:** `runTraverseDemo` and `runNetworkDemo` now return `inputLegs` (and `fixedPoints` for Network) so generated JS snippets mirror user tolerances cleanly — reuse this pattern for future interactive demos.
- **2026-12-20 — Shared HTML partials (paused):** Ticket `11` (`Status: open`) covers deduplicating header/footer between `docs/index.html` and `docs/api.html`; Vue is not needed yet unless richer app state (draggable SVGs, undo/redo, shareable URLs) is added.
