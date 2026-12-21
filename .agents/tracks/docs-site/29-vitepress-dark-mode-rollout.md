# 29 — Phased Dark Mode Support for VitePress Site

- **Status:** open
- **Type:** feature
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22

## Goal
Enable VitePress's built-in light/dark theme toggle (`appearance: true`) so readers can browse the documentation comfortably in dark mode right away, while giving not-yet-adapted interactive components (calculators and SVG diagrams) a clean, high-contrast light surface card in dark mode until they are gradually migrated to native dark-mode palettes.

## Phased Plan
### Phase 1 — Immediate Safe Dark Mode Toggle
1. Switch `appearance: false` → `appearance: true` in `docs/.vitepress/config.mts`.
2. Add clean `.dark` CSS variable overrides in `docs/.vitepress/theme/custom.css` for Markdown/API text surfaces (`.api-entry`, `.api-quick-jump`, `.api-meta-row`, `.api-link-pill`, hero text/eyebrow, `.concepts-grid` cards) using VitePress `--vp-c-*` tokens so prose and API cards look native in dark mode.
3. For components whose internal SVG strokes/fills or table colors are still light-mode tuned (`.playground-card`, `.docs-figure`, and embedded `<svg>` plots), apply an explicit clean light surface in `.dark` mode (`background: #ffffff; color: #18201c; border-color: var(--vp-c-divider);`) so every chart, label, and input stays 100% legible without visual glitches.
4. Add CSS smoke tests verifying `.dark` overrides and light-surface fallback rules exist in `docs/.vitepress/theme/custom.css`.

### Phase 2 — Gradual Native Dark Mode (Follow-Up)
- Migrate SVG plot colors in `docs/playground/svg-plots.js` and `docs/playground/docs-visuals.js` from hardcoded hex values to CSS custom properties (`var(--plot-bg)`, `var(--plot-axis)`, `var(--plot-grid)`, `var(--plot-text)`) so charts adapt natively in dark mode.
- Migrate calculator inputs/tables in `.playground-card` to native dark tokens and remove the Phase 1 light-surface fallback.

## Acceptance Criteria (Phase 1)
- [ ] `appearance: true` enabled in `docs/.vitepress/config.mts`.
- [ ] Prose pages, Learn pages, and `api.html` cards render cleanly in both light and dark modes.
- [ ] Calculators (`.playground-card`) and SVG figures (`.docs-figure`) keep crisp contrast on a clean light surface in dark mode.
- [ ] `npm run build:site && npx vitest run --no-color` pass 100%.

## Completion checklist (do not skip)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
