# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-22
- **Pinned baseline:** Tickets `01`–`31` are **all `Status: resolved`** and merged onto `main` (`18/18` test files, `330/330` tests passing; `npm run build:site` builds VitePress cleanly with zero dead links; `npm pack --dry-run` strictly 30 files / `54.9 kB`). VitePress site is LIVE via GitHub Actions at `https://simoneast.github.io/least-squares-plus/` with `paths:`-filtered deploys. `least-squares-plus@0.1.0` is live on npm; `src/` includes additive `standardizedResidual` / `standardizedResiduals` ready for `v0.2.0` (flagged as P0-1 docs–release skew in `/ux-research`).

## Current Strategic Focus & Active Tracks
- **2026-12-22:** Completed Ticket `30` (restored bold `700` homepage headings on `.lsp-home` + added middle hero **"Learn the concepts"** button), ran full clean-room `/ux-research` audit (`.agents/reviews/ux-research-2026-12-22.md`), autonomously actioned & verified all self-contained P0/P1/P2 findings in Ticket `31` (Excel 6-column **Fenceline Fit** fix, native browser `D.MMSS` note, live tab name alignment, `.mjs` / `"type": "module"` quick-start & Show-code header, `@0.1/+esm` CDN sync, `dms(45.3015)` comment precision, ESL idiom glosses), and queued Ticket `32` (`Review: gate`) for CEO decisions.

## Active Queue
- [x] `#1`–`#49` Tickets `01`–`29`, VitePress live site, `paths:` deploy filter, `perfect-docs-simon` & `vitepress-docs` skills, `github-repos` PAT note (2026-12-20 to 2026-12-22)
- [x] `#50 [Task]` Ticket `30`: Bold `700` homepage headings (`.lsp-home h1`–`h4`) & middle hero **"Learn the concepts"** CTA (`Status: resolved`, verify-simon `PASS`, merged 2026-12-22)
- [x] `#51 [Research]` Clean-room `/ux-research` audit saved to `.agents/reviews/ux-research-2026-12-22.md` (3 human personas + Agent Consumer, 2026-12-22)
- [x] `#52 [Task]` Ticket `31`: UX Research Action Pack — Excel columns, native `D.MMSS`, tab names, `.mjs` setup, CDN/`dms` precision & ESL polish (`Status: resolved`, verify-simon `PASS`, merged 2026-12-22)
- [ ] `#53 [Decision]` Ticket `32`: CEO decisions from UX research (`v0.2.0` npm release for `standardizedResiduals`, `Guides` top-nav dropdown, hero lead framing; `Status: open`, `Review: gate`)

## Pending CEO Decisions / `ready-for-review`
- **Ticket `32` (`Review: gate`):**
  1. **P0-1 (Highest priority):** Publish `least-squares-plus@0.2.0` to npm so live npm includes `standardizedResiduals` / `standardizedResidual` (currently `undefined` on npm `0.1.0`).
  2. **P1-4:** Add a `Guides` dropdown to the VitePress top nav bar (`First Script`, `Excel to Code`, `Using Least Squares in Surveying`, `Worked Case Studies`).
  3. **P2-4:** Lead homepage hero sentence 2 with universal curve/measurement terms before surveying terms.
- **Dark/Light default:** Confirm keeping `appearance: true` (follows user's OS setting by default) vs. forcing light default during Phase 1 (`appearance: { initialValue: 'light' }`).

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t24 && git branch -d agent/24-site-polish-ux` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t25 && git branch -d agent/25-vitepress-scaffold` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t26-27 && git branch -d agent/26-27-vitepress-cutover` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t28 && git branch -d agent/28-vitepress-visual-fixes` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t29 && git branch -d agent/29-vitepress-dark-mode` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t30 && git branch -d agent/30-homepage-headings-cta` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t31 && git branch -d agent/31-ux-research-fixes` *(merged 2026-12-22)*
- `rm -rf /home/spark/work/ux-try-lsp` *(clean-room UX scratch folder, 2026-12-22)*

## Rolling Handoff Note
- **2026-12-22:** Tickets `30` & `31` verified (`PASS`), merged, and pushed (`18/18` test files, `330/330` tests). Awaiting CEO call on Ticket `32` (`v0.2.0` npm release, `Guides` dropdown, hero lead order) and light vs. OS-default appearance.
