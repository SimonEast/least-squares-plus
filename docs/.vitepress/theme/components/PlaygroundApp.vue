<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue';
import { withBase } from 'vitepress';
import { VERSION } from 'least-squares-plus';
import { mountSurveyingTabs } from '../../../playground/surveying-demos.js';
import { mountShapesCurvesTabs } from '../../../playground/shapes-curves-demos.js';

const rootRef = ref<HTMLElement | null>(null);
const initialized = ref(false);

function activateTab(widget: Element, targetId: string) {
  const tabs = widget.querySelectorAll('[role="tab"]');
  const panels = widget.querySelectorAll('[role="tabpanel"]');

  for (const tab of tabs) {
    const isMatch = tab.getAttribute('data-tab-target') === targetId;
    tab.setAttribute('aria-selected', String(isMatch));
  }
  for (const panel of panels) {
    (panel as HTMLElement).hidden = panel.id !== targetId;
  }
}

function initPlayground(root: HTMLElement) {
  if (initialized.value) return;
  initialized.value = true;

  // 1. Sync version badge from library source of truth.
  const versionBadge = root.querySelector('#version-badge');
  if (versionBadge) versionBadge.textContent = `v${VERSION}`;

  // 2. Mount interactive surveying, shape, curve, and formula calculators.
  const playgroundCard = root.querySelector('#playground .playground-card') as HTMLElement | null;
  if (playgroundCard) {
    mountSurveyingTabs(playgroundCard);
  }
  const playgroundEl = root.querySelector('#playground') as HTMLElement | null;
  if (playgroundEl) {
    mountShapesCurvesTabs(playgroundEl);
  }

  // 3. Accessible tab switching & copy buttons for #playground and #developers.
  for (const widget of root.querySelectorAll('[data-tab-widget]')) {
    for (const tab of widget.querySelectorAll('[role="tab"]')) {
      tab.addEventListener('click', () => {
        if (tab.hasAttribute('disabled')) return;
        const targetId = tab.getAttribute('data-tab-target');
        if (targetId) activateTab(widget, targetId);
      });
    }

    const copyBtn = widget.querySelector('[data-copy-active]');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const activePanel = widget.querySelector('[role="tabpanel"]:not([hidden])');
        const text = activePanel?.textContent?.trim() ?? '';
        if (!text) return;

        const originalLabel = copyBtn.textContent;
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = 'Copied';
          copyBtn.classList.add('is-copied');
        } catch {
          // Clipboard API may be unavailable on insecure origins; fall back to selection.
          const range = document.createRange();
          range.selectNodeContents(activePanel!);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          copyBtn.textContent = 'Selected';
        }
        window.setTimeout(() => {
          copyBtn.textContent = originalLabel;
          copyBtn.classList.remove('is-copied');
        }, 1500);
      });
    }
  }

  // 4. Global JS / TS toggle wiring for any [data-global-lang] controls.
  const globalLangButtons = root.querySelectorAll('[data-global-lang]');
  for (const btn of globalLangButtons) {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-global-lang');
      for (const other of globalLangButtons) {
        other.setAttribute('aria-selected', String(other === btn));
      }
      for (const card of root.querySelectorAll('[data-lang-card]')) {
        const matchingTab = card.querySelector(`[role="tab"][data-lang="${lang}"]`);
        const targetId = matchingTab?.getAttribute('data-tab-target');
        if (targetId) activateTab(card, targetId);
      }
    });
  }
}

onMounted(async () => {
  await nextTick();
  if (rootRef.value) {
    initPlayground(rootRef.value);
  }
});

watch(rootRef, (el) => {
  if (el) initPlayground(el);
});
</script>

<template>
  <ClientOnly>
    <div ref="rootRef" id="top" class="lsp-home">
      <!-- Hero -->
      <section class="hero">
        <div class="container">
          <div class="eyebrow">
            <span class="version-pill" id="version-badge">v{{ VERSION }}</span>
            <span class="badge">Free browser calculators</span>
            <span class="badge">JavaScript &amp; TypeScript library</span>
            <span class="badge">Zero runtime dependencies</span>
          </div>
          <h1>Least Squares Plus</h1>
          <p class="hero-lead">
            A <strong>JavaScript &amp; TypeScript library</strong> paired with
            <strong>free in-browser calculators</strong> for adjusting noisy measurements so they
            fit the geometry or formula you expect. Use the calculators right here to fit a line or
            curve, square up a right-angle triangle, align a fenceline, or close a surveying
            traverse and balance a network — or drop the library into Node.js or any web app for
            custom formulas, batch scripts, and custom tolerances.
          </p>
          <div class="hero-actions">
            <a class="btn-primary" href="#playground">Try the calculators</a>
            <a class="btn-secondary" :href="withBase('/learn-why.html')">Learn the concepts</a>
            <a class="btn-secondary" :href="withBase('/api.html')"
              >Explore the JavaScript &amp; TypeScript API →</a
            >
          </div>
        </div>
      </section>

      <!-- Full-Width Interactive Calculator Playground -->
      <section class="section-playground" id="playground" aria-label="Interactive calculators">
        <div class="container">
          <div class="playground-card" data-tab-widget>
            <div class="playground-tablist" role="tablist" aria-label="Calculator tools">
              <button
                type="button"
                class="tab-btn"
                role="tab"
                id="calc-tab-curves"
                aria-selected="true"
                aria-controls="calc-panel-curves"
                data-tab-target="calc-panel-curves"
              >
                Line &amp; Curve Fit
              </button>
              <button
                type="button"
                class="tab-btn"
                role="tab"
                id="calc-tab-traverse"
                aria-selected="false"
                aria-controls="calc-panel-traverse"
                data-tab-target="calc-panel-traverse"
              >
                Traverse
              </button>
              <button
                type="button"
                class="tab-btn"
                role="tab"
                id="calc-tab-network"
                aria-selected="false"
                aria-controls="calc-panel-network"
                data-tab-target="calc-panel-network"
              >
                Network
              </button>
              <button
                type="button"
                class="tab-btn"
                role="tab"
                id="calc-tab-polygon"
                aria-selected="false"
                aria-controls="calc-panel-polygon"
                data-tab-target="calc-panel-polygon"
              >
                Fenceline Fit
              </button>
              <button
                type="button"
                class="tab-btn"
                role="tab"
                id="calc-tab-triangle"
                aria-selected="false"
                aria-controls="calc-panel-triangle"
                data-tab-target="calc-panel-triangle"
              >
                Right Triangle
              </button>
              <button
                type="button"
                class="tab-btn"
                role="tab"
                id="calc-tab-formulas"
                aria-selected="false"
                aria-controls="calc-panel-formulas"
                data-tab-target="calc-panel-formulas"
              >
                Formula Examples
              </button>
            </div>

            <div
              id="calc-panel-curves"
              class="playground-panel"
              role="tabpanel"
              aria-labelledby="calc-tab-curves"
            ></div>

            <div
              id="calc-panel-polygon"
              class="playground-panel"
              role="tabpanel"
              aria-labelledby="calc-tab-polygon"
              hidden
            ></div>

            <div
              id="calc-panel-triangle"
              class="playground-panel"
              role="tabpanel"
              aria-labelledby="calc-tab-triangle"
              hidden
            >
              <div class="playground-panel-header">
                <div>
                  <h3>Right-angle triangle calculator</h3>
                  <p>
                    Enter your three measured side lengths and a tolerance for each side. Set a
                    tolerance to <code>0</code> to lock that measurement in place.
                  </p>
                </div>
              </div>

              <div class="demo-presets">
                <span class="demo-presets-label">Example:</span>
                <button type="button" class="reset-btn" id="tri-reset">Reset 3-4-5 triangle</button>
              </div>

              <div class="demo-toolbar">
                <div id="tri-loss-host"></div>
              </div>

              <div class="tri-layout">
                <div class="tri-figure" id="tri-figure">
                  <svg
                    class="tri-svg"
                    viewBox="0 0 280 170"
                    role="img"
                    aria-label="Right triangle diagram showing sides a, b, and hypotenuse c"
                  >
                    <polygon
                      id="tri-poly"
                      points="50,138 220,138 50,36"
                      fill="#e3f2ed"
                      stroke="#0f6b53"
                      stroke-width="2.5"
                      stroke-linejoin="round"
                    />
                    <polyline
                      points="50,124 64,124 64,138"
                      fill="none"
                      stroke="#0f6b53"
                      stroke-width="1.5"
                    />
                    <text
                      id="tri-label-a"
                      x="135"
                      y="156"
                      text-anchor="middle"
                      fill="#18201c"
                      font-size="12"
                      font-family="ui-monospace, monospace"
                    >
                      a = 2.953
                    </text>
                    <text
                      id="tri-label-b"
                      x="42"
                      y="90"
                      text-anchor="end"
                      fill="#18201c"
                      font-size="12"
                      font-family="ui-monospace, monospace"
                    >
                      b = 4.035
                    </text>
                    <text
                      id="tri-label-c"
                      x="150"
                      y="74"
                      text-anchor="start"
                      fill="#0f6b53"
                      font-weight="700"
                      font-size="12"
                      font-family="ui-monospace, monospace"
                    >
                      c = 5.000
                    </text>
                  </svg>
                </div>

                <div class="tri-table-wrap">
                  <table class="tri-table">
                    <thead>
                      <tr>
                        <th>Side</th>
                        <th>Measured</th>
                        <th>Tolerance</th>
                        <th class="num">Adjusted</th>
                        <th class="num">Residual</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td class="tri-side-label">a</td>
                        <td>
                          <label class="sr-only" for="tri-a-val">Side a measured value</label>
                          <input id="tri-a-val" type="number" step="0.05" min="0.01" value="3.0" />
                        </td>
                        <td>
                          <label class="sr-only" for="tri-a-tol">Side a tolerance</label>
                          <input id="tri-a-tol" type="number" step="0.01" min="0" value="0.1" />
                        </td>
                        <td class="num" id="tri-a-adj">2.953</td>
                        <td class="num tri-residual nonzero" id="tri-a-res">-0.0475</td>
                      </tr>
                      <tr>
                        <td class="tri-side-label">b</td>
                        <td>
                          <label class="sr-only" for="tri-b-val">Side b measured value</label>
                          <input id="tri-b-val" type="number" step="0.05" min="0.01" value="4.1" />
                        </td>
                        <td>
                          <label class="sr-only" for="tri-b-tol">Side b tolerance</label>
                          <input id="tri-b-tol" type="number" step="0.01" min="0" value="0.1" />
                        </td>
                        <td class="num" id="tri-b-adj">4.035</td>
                        <td class="num tri-residual nonzero" id="tri-b-res">-0.0648</td>
                      </tr>
                      <tr>
                        <td class="tri-side-label">c</td>
                        <td>
                          <label class="sr-only" for="tri-c-val">Side c measured value</label>
                          <input id="tri-c-val" type="number" step="0.05" min="0.01" value="5.0" />
                        </td>
                        <td>
                          <label class="sr-only" for="tri-c-tol">Side c tolerance</label>
                          <input id="tri-c-tol" type="number" step="0.01" min="0" value="0" />
                        </td>
                        <td class="num tri-locked" id="tri-c-adj">5.000</td>
                        <td class="num tri-residual" id="tri-c-res">0.0000</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="tri-status" id="tri-status" aria-live="polite">
                Ready to solve right in your browser.
              </div>
            </div>

            <div
              id="calc-panel-formulas"
              class="playground-panel"
              role="tabpanel"
              aria-labelledby="calc-tab-formulas"
              hidden
            ></div>
          </div>
        </div>
      </section>

      <!-- Six Key Ideas (2x3 Grid) -->
      <section class="section" id="concepts">
        <div class="container">
          <div class="section-heading">
            <h2>Key ideas to know before you start</h2>
            <p>
              Every calculator and library function shares these same six terms, so once you know
              them here you can read any result.
            </p>
          </div>

          <div class="concepts-grid">
            <article class="concept-card">
              <div class="concept-kicker">01 · Input</div>
              <h3>Measurement &amp; tolerance</h3>
              <p>
                A <strong>measurement</strong> is a raw field value you give the solver, such as a
                distance or a bearing. Its <strong>tolerance</strong> is how much wiggle room it has
                in those same units. Bigger means more stretch; <code>0</code> locks it in place.
              </p>
              <div class="concept-formula">{ value: 5.0, tolerance: 0 }</div>
            </article>

            <article class="concept-card">
              <div class="concept-kicker">02 · Output</div>
              <h3>Residual (adjusted − observed)</h3>
              <p>
                Every <strong>residual</strong> is the correction added to a measurement to reach
                its final value. Measure <code>10.0</code>, adjust to <code>9.95</code>, and the
                residual is <code>-0.05</code>.
              </p>
              <div class="concept-formula">residual = adjusted − observed</div>
            </article>

            <article class="concept-card">
              <div class="concept-kicker">03 · Loss mode</div>
              <h3>L2 vs L1 vs Huber</h3>
              <p>
                <strong>L2</strong> (least squares) spreads small random errors smoothly across all
                measurements. <strong>L1</strong> (least absolute error) stops one bad blunder from
                pulling the answer off course. <strong>Huber</strong> blends the two: it treats
                small normal errors like <strong>L2</strong> (smooth averaging) and caps the pull of
                big outliers like <strong>L1</strong> once they pass the cutoff <code>k</code>
                (default <code>1.345</code>).
              </p>
              <div class="concept-formula">loss: 'l2' | 'l1' | { type: 'huber' }</div>
            </article>

            <article class="concept-card">
              <div class="concept-kicker">04 · Stopping</div>
              <h3>Convergence</h3>
              <p>
                The solver stops as soon as further steps stop making a meaningful difference,
                instead of always running to <code>maxIterations</code>. Check
                <code>converged</code> and <code>stopReason</code> on every result.
              </p>
              <div class="concept-formula">stopReason: 'step-tolerance'</div>
            </article>

            <article class="concept-card">
              <div class="concept-kicker">05 · Holding exact</div>
              <h3>Locking measurements</h3>
              <p>
                Set <code>tolerance: 0</code> on any single measurement to hold it completely fixed
                while the rest adjust around it. In traverses and networks, turn on
                <code>lockBearings</code> to keep every bearing fixed so only distances move.
              </p>
              <div class="concept-formula">{ lockBearings: true }</div>
            </article>

            <article class="concept-card">
              <div class="concept-kicker">06 · Long vs short legs</div>
              <h3>Distance scaling</h3>
              <p>
                With <code>absolute</code> scaling, every leg shares the exact distance tolerance
                you typed. With <code>proportional</code> scaling, longer legs automatically get a
                little more wiggle room than short ones.
              </p>
              <div class="concept-formula">distanceScaling: 'absolute' | 'proportional'</div>
            </article>
          </div>
        </div>
      </section>

      <!-- Compact Developer Install Section -->
      <section class="section" id="developers">
        <div class="container">
          <div class="section-heading">
            <h2>For developers</h2>
            <p>
              Everything powering these calculators ships as a lightweight, zero-dependency ES
              module for Node.js and modern browsers, with built-in TypeScript types.
            </p>
          </div>

          <div class="dev-grid">
            <div class="dev-copy">
              <p>
                Use <code>least-squares-plus</code> in scripts, spreadsheets-to-code pipelines, or
                your own web apps whenever you want custom formulas, batch processing, or full
                control over tolerances and stopping limits.
              </p>
              <div class="hero-actions">
                <a class="btn-primary" :href="withBase('/api.html')"
                  >Explore the JavaScript &amp; TypeScript API →</a
                >
              </div>
            </div>

            <div class="install-panel" data-tab-widget>
              <div class="tab-bar">
                <div class="tab-group" role="tablist" aria-label="Install method">
                  <button
                    type="button"
                    class="tab-btn"
                    role="tab"
                    id="install-tab-npm"
                    aria-selected="true"
                    aria-controls="install-panel-npm"
                    data-tab-target="install-panel-npm"
                  >
                    npm
                  </button>
                  <button
                    type="button"
                    class="tab-btn"
                    role="tab"
                    id="install-tab-cdn"
                    aria-selected="false"
                    aria-controls="install-panel-cdn"
                    data-tab-target="install-panel-cdn"
                  >
                    Browser HTML
                  </button>
                </div>
                <button type="button" class="copy-btn" data-copy-active>Copy</button>
              </div>
              <pre
                id="install-panel-npm"
                class="code-block"
                role="tabpanel"
                aria-labelledby="install-tab-npm"
              ><code>npm install least-squares-plus</code></pre>
              <pre
                id="install-panel-cdn"
                class="code-block"
                role="tabpanel"
                aria-labelledby="install-tab-cdn"
                hidden
              ><code>&lt;script type="module"&gt;
  import { adjustRightTriangle } from 'https://cdn.jsdelivr.net/npm/least-squares-plus@1/+esm';

  const tri = adjustRightTriangle({
    a: { value: 3.0, tolerance: 0.1 },
    b: { value: 4.1, tolerance: 0.1 },
    c: { value: 5.0, tolerance: 0 },
  });
  console.log(tri.values);
&lt;/script&gt;</code></pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  </ClientOnly>
</template>
