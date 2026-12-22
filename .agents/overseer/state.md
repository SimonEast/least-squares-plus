# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-22
- **Pinned baseline:** Tickets `01`–`32` are **all `Status: resolved`** and merged onto `main` (`18/18` test files, `336/336` tests passing; `npm run build:site` builds VitePress cleanly in `5.41s` with zero dead links; `npm pack --dry-run` produces `least-squares-plus-1.0.0.tgz`, 30 files / `55.0 kB`, excluding `docs/`, `.github/`, `scripts/`). VitePress site is LIVE via GitHub Actions at `https://simoneast.github.io/least-squares-plus/` with `paths:`-filtered deploys and `appearance: true` (OS dark/light default). Package is prepared at **`v1.0.0`** on `main`, awaiting Mac `npm publish` (currently `0.1.0` on npm).

## Current Strategic Focus & Active Tracks
- **2026-12-22:** Completed Ticket `32` (`v1.0.0` release prep across `package.json`, `package-lock.json`, `src/index.ts`, `docs/api.md`, `README.md`, `CHANGELOG.md`, `@1/+esm` CDN links across README/docs/PlaygroundApp, verbatim Node 22 `start-code.md` output including `standardizedResiduals`, top-nav `"Learn"` dropdown with Start & Guides + Concepts groups, task-first homepage hero lead order, keeping `appearance: true`) and refined global `vitepress-docs` skill in `SimonEast/.agents`.

## Active Queue
- [x] `#1`–`#52` Tickets `01`–`31`, VitePress live site, `paths:` deploy filter, `/ux-research` audit (`.agents/reviews/ux-research-2026-12-22.md`), `perfect-docs-simon` & `vitepress-docs` skills, `github-repos` PAT note (2026-12-20 to 2026-12-22)
- [x] `#53 [Task]` Ticket `32`: `v1.0.0` release prep, top-nav `"Learn"` dropdown, hero lead order, keeping `appearance: true` (`Status: resolved`, verify-simon Pass 2 `PASS`, merged 2026-12-22)
- [x] `#54 [Skill]` Refined `vitepress-docs` skill in `SimonEast/.agents` (general `simon-vitepress.scss` reference + `layout: page` typography scope note, committed & pushed 2026-12-22)

## Pending CEO Actions
- **Publish `v1.0.0` to npm from Mac:** Run `git pull && npm publish` (plus `git tag v1.0.0 && git push --tags` if tagging the release) so live npm and `@1/+esm` CDN links serve `1.0.0` with `standardizedResiduals`.

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t24 && git branch -d agent/24-site-polish-ux` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t25 && git branch -d agent/25-vitepress-scaffold` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t26-27 && git branch -d agent/26-27-vitepress-cutover` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t28 && git branch -d agent/28-vitepress-visual-fixes` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t29 && git branch -d agent/29-vitepress-dark-mode` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t30 && git branch -d agent/30-homepage-headings-cta` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t31 && git branch -d agent/31-ux-research-fixes` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t32 && git branch -d agent/32-v1-release-and-nav` *(merged 2026-12-22)*
- `rm -rf /home/spark/work/ux-try-lsp` *(clean-room UX scratch folder, 2026-12-22)*

## Rolling Handoff Note
- **2026-12-22:** Tickets `01`–`32` all resolved, merged, and pushed (`18/18` test files, `336/336` tests). `v1.0.0` is ready for `npm publish` from Simon's Mac; `vitepress-docs` skill refined and pushed to `SimonEast/.agents`.
