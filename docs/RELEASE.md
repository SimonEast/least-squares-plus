# Release Workflow Guide

Repeatable checklist for cutting `v0.1.0` and all future releases of **Least Squares Plus** (`least-squares-plus`). Every command below is verified against `package.json`.

## Responsibility Split (90% Agent / 10% Maintainer)

- **Agent (Steps 1–3, 4.1, 4.3, 5):** Syncs docs & showcase site bundle, runs all verification gates, updates `CHANGELOG.md`, bumps version & creates the annotated git tag, pushes `main` + tags, inspects the `npm pack` tarball, and (after publish) runs the post-publish smoke check and creates the GitHub Release.
- **Maintainer / CEO (Step 4.2):** Performs final spot-check and runs `npm publish --access public` locally (authenticated with npm 2FA).

---

## 0. Initial One-Time Setup *(First Release Only)*

Before the very first publish of a new package, confirm:

1. **Package name availability:** `npm view least-squares-plus version` returns `E404` (available).
2. **`package.json` metadata:** Verify `name`, `version` (`0.1.0`), `description`, `keywords`, `homepage` (`https://simoneast.github.io/least-squares-plus/`), `repository`, `bugs`, `license` (`MIT`), `author`, `type: "module"`, `exports`, `files` (`["dist", "README.md", "LICENSE"]`), `prepublishOnly`, and zero runtime `dependencies`.
3. **Root `LICENSE` & `CHANGELOG.md`:** Present and dated.
4. **Local npm authentication (Maintainer):** Run `npm login` and confirm `npm whoami` prints your npm username with 2FA enabled on your npm account.
5. **GitHub Pages (optional, one-time):** In GitHub **Settings → Pages**, set **Source** to **Deploy from a branch** → `main` → `/docs` so `https://simoneast.github.io/least-squares-plus/` stays live automatically on every push to `main`.

---

## 1. Sync Docs & Showcase Site Bundle *(Agent)*

If any library code, exports, or docs changed since the last site build, rebuild the browser copy under `docs/lib/` and spot-check version references:

```bash
npm run build:site    # Builds dist/ and copies clean browser ESM modules into docs/lib/
```

Verify and update if needed:
- **`README.md`**: versioned jsDelivr CDN snippet (`@0.1/+esm`), API examples, and `#playground` link.
- **`docs/index.html` & `docs/api.html`**: version badges read `VERSION` from `docs/lib/index.js` automatically; confirm any newly added APIs or examples are reflected.

Commit any refreshed `docs/lib/` or doc updates to `main` before tagging.

---

## 2. Pre-Release Verification Gates *(Agent)*

Start from a clean `main` working tree (`git status` clean, latest `origin/main` pulled) and run every gate:

```bash
npm ci
npm run typecheck          # TypeScript check (tsc --noEmit)
npm run build              # Library build → dist/ (ESM + .d.ts + source maps)
npm run build:site         # Rebuild docs/lib/ browser bundle
npx vitest run --no-color  # Full test suite (unit, surveying, DOM integration, strict XML)
npm pack --dry-run         # Preview exact files included in the npm tarball
```

All commands must exit `0`. Confirm `npm pack --dry-run` includes only `package.json`, `README.md`, `LICENSE`, and `dist/` — never `tests/`, `docs/`, `scripts/`, or `.agents/`.

---

## 3. Update `CHANGELOG.md` & Bump Version *(Agent)*

Least Squares Plus follows [Semantic Versioning 2.0.0](https://semver.org/) and [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/).

1. **Update `CHANGELOG.md`**:
   - Move items from `## [Unreleased]` under a new dated release heading: `## [X.Y.Z] - YYYY-MM-DD` (grouped under `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security` as applicable).
   - Leave an empty `## [Unreleased]` section at the top.
   - Update the comparison links at the bottom of `CHANGELOG.md`.
   - Commit the changelog update:
     ```bash
     git add CHANGELOG.md
     git commit -m "docs(release): prepare changelog for vX.Y.Z"
     ```

2. **Bump `package.json` & create an annotated git tag**:
   - **Initial `v0.1.0` release** (`package.json` is already set to `"0.1.0"`): create the annotated tag directly on the release commit:
     ```bash
     git tag -a v0.1.0 -m "Release v0.1.0"
     ```
   - **Subsequent releases (`v0.1.1+`)**: use `npm version`, which updates `package.json` / `package-lock.json`, commits the bump, and creates an annotated `vX.Y.Z` tag:
     ```bash
     npm version patch -m "chore(release): v%s"   # bug fixes
     # or: npm version minor -m "chore(release): v%s"   # backward-compatible features
     # or: npm version major -m "chore(release): v%s"   # breaking API changes
     ```
   - Remember to update `VERSION` in `src/index.ts` and re-run `npm run build:site` before tagging when bumping versions.

3. **Push commit and tag to GitHub**:
   ```bash
   git push --follow-tags
   ```

---

## 4. Publish to npm

`package.json` defines a `prepublishOnly` hook that automatically enforces:

```json
"prepublishOnly": "npm run typecheck && npm run build && npm test"
```

### 4.1 Inspect the unpacked tarball *(Agent)*

Before handing off for publish, verify the real tarball contents:

```bash
npm pack
tar -tzf least-squares-plus-*.tgz
rm least-squares-plus-*.tgz
```

Verify that all compiled ESM modules and `.d.ts` declarations are present:
- `package/dist/index.js`, `package/dist/index.d.ts`
- `package/dist/adjust.js`, `package/dist/surveying.js`, `package/dist/triangles.js`, `package/dist/fit-polygon.js`, `package/dist/fit-curves.js`, `package/dist/dms.js` (plus `.d.ts` files and `dist/core/*`)
- `package/README.md`, `package/LICENSE`, `package/package.json`

### 4.2 Final Check & Publish *(Maintainer / CEO)*

Pull `main` locally, do a final spot-check, and publish with npm 2FA:

```bash
git checkout main && git pull
npm whoami
npm publish --access public
```

Enter your 2FA one-time password when prompted (or pass `--otp=<code>`).

*(For CI/GitHub Actions Trusted Publishing with `permissions: id-token: write`, use `npm publish --provenance --access public`; do not pass `--provenance` when publishing from a local machine.)*

### 4.3 Post-publish smoke check *(Agent)*

Once published, install the package into a clean temporary directory and verify ESM import + runtime adjustment:

```bash
mkdir -p "$HOME/tmp-lsp-smoke" && cd "$HOME/tmp-lsp-smoke"
npm init -y
npm install least-squares-plus@latest
node --input-type=module -e "import { adjustRightTriangle, dms, VERSION } from 'least-squares-plus'; const r = adjustRightTriangle({ a: { value: 3, tolerance: 0.1 }, b: { value: 4.1, tolerance: 0.1 }, c: { value: 5, tolerance: 0 } }); console.log({ VERSION, converged: r.converged, a: r.values.a.toFixed(3), b: r.values.b.toFixed(3), bearing: dms(45.3015).toFixed(4) });"
```

Confirm it prints `converged: true` with `a: '2.953'`, `b: '4.035'`, and spot-check:
- `https://www.npmjs.com/package/least-squares-plus`
- `https://cdn.jsdelivr.net/npm/least-squares-plus@0.1/+esm`

---

## 5. Create the GitHub Release *(Agent or Maintainer)*

Create a GitHub Release for the pushed tag (`v0.1.0` / `vX.Y.Z`) using the matching `CHANGELOG.md` section as the release notes:

- **Via GitHub CLI (`gh`)**:
  ```bash
  gh release create v0.1.0 --title "v0.1.0" --notes "See CHANGELOG.md for full details."
  ```
- **Via GitHub Web UI**: open **Releases → Draft a new release**, select the `vX.Y.Z` tag, paste the prepared changelog section, and click **Publish release**.
