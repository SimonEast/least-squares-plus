# 11 — Lightweight Shared Header/Footer Partials for `docs/` Pages

- **Status:** open
- **Type:** chore
- **Review:** auto
- **Track:** showcase-site
- **Blocked by:** 10
- **Created:** 2026-12-20

## Goal
Keep the shared navigation bar and footer across `docs/index.html` and `docs/api.html` (and any future pages) from drifting out of sync by introducing a lightweight, zero-dependency build-time partial injection step inside `scripts/build-site.mjs` (plus a Vitest parity assertion).

## Notes
- Logged from CEO review of Ticket `07` on 2026-12-20: *"Now that we have 2 HTML pages, it's possible they may get out of sync if agents aren't careful. Keep a note about that. Maybe we can look into a lightweight template system to keep only one copy of menus + footer etc."*
- Keep it zero-dependency (e.g., `<!-- @include:header -->` / `<!-- @include:footer -->` markers or tiny Node script in `scripts/build-site.mjs` reading `site-partials/`), keeping `docs/*.html` static and directly deployable on GitHub Pages.
