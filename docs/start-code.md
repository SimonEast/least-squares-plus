---
title: "Quick Start: Running Your First Script — Least Squares Plus"
description: Step-by-step guide to running least-squares-plus in Node.js 22 LTS with zero prior coding experience, plus a single-file browser CDN option.
---

# Quick Start: Running Your First Script

Install Node.js once, save one small file, and run your first adjustment on your own computer. No prior command-line experience is assumed.

Want zero setup at all? Use the [single-file browser option](#browser-cdn) at the bottom of this page or the [online calculators](./start-web.html).

## Step 1: Install Node.js 22 LTS {#install-node}

Node.js is the free program that runs JavaScript files outside a web browser. It comes bundled with `npm`, the tool that downloads packages like `least-squares-plus`.

1. Visit [nodejs.org](https://nodejs.org/).
2. Download the **LTS** installer for Windows, macOS, or Linux (version 22 or newer).
3. Run the installer and keep all default options.

## Step 2: Open a terminal and check the version {#open-terminal}

A terminal is a simple text window where you type commands one line at a time.

- **Windows:** Press the Start key, type `PowerShell`, and press Enter.
- **macOS:** Press `Cmd + Space`, type `Terminal`, and press Enter.
- **Linux:** Open your system's **Terminal** app.

Type this line and press Enter to confirm Node.js is ready:

```bash
node -v
```

You should see a version number starting with `v22` or higher.

## Step 3: Create a project folder and install the library {#create-folder}

Run these four lines one at a time. They create a new folder named `my-adjustment`, set it up for packages, and install `least-squares-plus`:

```bash
mkdir my-adjustment
cd my-adjustment
npm init -y
npm install least-squares-plus
```

The folder now contains a `package.json` file and a `node_modules` folder holding the library. You only need to run these setup lines once per project folder.

## Step 4: Save `adjust.mjs` {#save-script}

Open any plain text editor (Notepad on Windows, TextEdit set to plain text on macOS, or VS Code). Paste the script below — or the snippet from **Show code** in the [online calculators](./start-web.html#show-code) — and save it inside `my-adjustment` as `adjust.mjs`. The `.mjs` ending tells Node.js that the file uses `import`.

This example calls [`adjustRightTriangle`](./api.html#adjustRightTriangle) on a 3–4–5 triangle with a slight error on side `b` and a locked hypotenuse `c` (see [Locking a Measurement](./learn-core.html#locking)):

```js
import { adjustRightTriangle } from 'least-squares-plus';

const result = adjustRightTriangle({
  a: { value: 3.0, tolerance: 0.1 },
  b: { value: 4.1, tolerance: 0.1 },
  c: { value: 5.0, tolerance: 0 },
});

console.log(JSON.stringify(result, null, 2));
```

## Step 5: Run the script {#run-script}

Back in your terminal (still inside `my-adjustment`), run:

```bash
node adjust.mjs
```

Exact output from Node 22:

```text
{
  "values": {
    "a": 2.9525479139118502,
    "b": 4.035153134152359,
    "c": 5.000000000000482
  },
  "residuals": {
    "a": -0.04745208608814977,
    "b": -0.06484686584764088,
    "c": 4.82280881897168e-13
  },
  "standardizedResiduals": {
    "a": -0.4745208608814977,
    "b": -0.6484686584764088,
    "c": 0
  },
  "cost": 0.645681648437911,
  "converged": true,
  "stopReason": "step-tolerance",
  "iterations": 12
}
```

Look at `values` for the cleaned-up sides, `residuals` for each correction, `standardizedResiduals` for each correction measured in tolerances (`0` when locked), and `converged: true` to confirm the solver finished cleanly (explained in [Convergence](./learn-core.html#convergence)).

## Alternative: zero-install HTML file (jsDelivr CDN) {#browser-cdn}

Do not want to install Node.js? Save this as `triangle.html`, double-click it to open in your browser, and check the browser's developer console (press `F12`) to see the exact same output:

```html
<!doctype html>
<html lang="en">
  <body>
    <p>Open the browser console (F12) to view the result.</p>
    <script type="module">
      import { adjustRightTriangle } from 'https://cdn.jsdelivr.net/npm/least-squares-plus@1/+esm';

      const result = adjustRightTriangle({
        a: { value: 3.0, tolerance: 0.1 },
        b: { value: 4.1, tolerance: 0.1 },
        c: { value: 5.0, tolerance: 0 },
      });

      console.log(result);
    </script>
  </body>
</html>
```

::: details Troubleshooting: common first-time errors
- **`Cannot find module 'least-squares-plus'`:** Check that you ran `npm install least-squares-plus` inside the same folder where `adjust.mjs` is saved.
- **`node: command not found`:** Close and reopen your terminal after installing Node.js so it picks up the new program path.
- **`SyntaxError: Cannot use import statement outside a module`:** Rename the file to end in `.mjs` instead of `.js`.
:::

Next up: learn the core ideas behind these numbers in [1. Why Measurements Disagree](./learn-why.html).
