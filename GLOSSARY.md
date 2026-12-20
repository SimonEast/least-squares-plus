# least-squares-plus

A universal TypeScript/JavaScript library (Node and browser) for weighted least-squares and least-absolute-error adjustments across surveying traverses, multi-loop networks, triangles, and best-fit shapes or curves.

## Language

### Core Adjustment Terms

**Measurement**:
A raw field value fed into an adjustment — such as a side length, a **Bearing**, or a horizontal distance.
_Avoid_: observation, raw input

**Tolerance**:
The expected wiggle room on a **Measurement**, in the same units as the **Measurement** itself. A larger **Tolerance** lets the solver stretch that value more; `0` locks it in place so it does not move.
_Avoid_: sigma, stdDev, weight

**Residual**:
The correction added to a **Measurement** to reach its adjusted value (`adjusted - observed`).
_Avoid_: error, diff, delta

**L2 (Least Squares)**:
An adjustment method that minimizes the sum of squared weighted **Residuals**, distributing small random errors smoothly across all **Measurements**.
_Avoid_: OLS, WLS (in user-facing docs without context)

**L1 (Least Absolute Error)**:
An adjustment method that minimizes the sum of plain absolute weighted **Residuals**, reducing the pull of a single gross blunder on the rest of the **Measurements**.
_Avoid_: LAD, Manhattan norm

**Convergence**:
The point where further solver steps change the answer by less than a tiny threshold, ending the adjustment cleanly without waiting for `maxIterations`.
_Avoid_: zero-residual stop

### Surveying Geometry Terms

**Bearing**:
A horizontal direction measured clockwise from North in decimal degrees (`0` to `360`).
_Avoid_: azimuth, heading

**D.MMSS**:
Compact surveyor notation for degrees, minutes, and seconds (for example, `45.3015` means 45° 30' 15"), converted to decimal **Bearing** via `dms()`.
_Avoid_: sexagesimal

**Station**:
A named 2D point `(east, north)` where one or more **Legs** meet; its coordinates may be free to adjust or held as a **Fixed Point**.
_Avoid_: vertex, node

**Fixed Point**:
A **Station** whose `(east, north)` coordinates are known in advance and held exact during an adjustment.
_Avoid_: control point, anchor, pin

**Leg**:
A measured connection from one **Station** to another, carrying a **Bearing** **Measurement**, a horizontal distance **Measurement**, or both.
_Avoid_: edge, segment, shot

**Traverse**:
A single ordered sequence or closed loop of **Legs** starting from a **Fixed Point**.
_Avoid_: path, single loop

**Misclosure**:
The gap between where an unadjusted **Traverse** ends and where it is supposed to close (for example, back at the starting **Fixed Point**).
_Avoid_: closure error, loop gap

**Network**:
Two or more **Stations** linked by **Legs** in any layout, including multi-loop blocks with cross-ties across the middle.
_Avoid_: graph, mesh
