/**
 * Surveyor bearing conversion helpers for `D.MMSS` notation ↔ decimal degrees.
 *
 * `D.MMSS` packs degrees, minutes, and seconds into one decimal number:
 * for example `45.3015` means `45° 30' 15"`, and `45.30155` means `45° 30' 15.5"`.
 */
/**
 * Convert surveyor `D.MMSS` notation to decimal degrees.
 *
 * Examples:
 * - `dms(45.3015)` → `45.50416666666667`
 * - `dms(-45.3015)` → `-45.50416666666667`
 * - `dms(45.30155)` → `45.504305555555555`
 */
export function dms(dmmss) {
    if (typeof dmmss !== 'number' || !Number.isFinite(dmmss)) {
        throw new Error(`dms() expects a finite number in D.MMSS format, got ${String(dmmss)}.`);
    }
    const sign = dmmss < 0 ? -1 : 1;
    const abs = Math.abs(dmmss);
    // Small epsilon guards against IEEE 754 representation noise such as
    // `(45.30 - 45) * 100 === 29.999999999999716`.
    const degrees = Math.floor(abs + 1e-12);
    const minutesAndSeconds = (abs - degrees) * 100;
    const minutes = Math.floor(minutesAndSeconds + 1e-10);
    const rawSeconds = (minutesAndSeconds - minutes) * 100;
    const seconds = rawSeconds < 0 && rawSeconds > -1e-9 ? 0 : rawSeconds;
    if (minutes >= 60) {
        throw new Error(`Invalid minutes (${minutes}) in D.MMSS value ${dmmss}. Minutes must be between 0 and 59.`);
    }
    if (seconds >= 60 - 1e-9) {
        throw new Error(`Invalid seconds (${seconds}) in D.MMSS value ${dmmss}. Seconds must be less than 60.`);
    }
    const decimalDegrees = degrees + minutes / 60 + seconds / 3600;
    return decimalDegrees === 0 ? 0 : sign * decimalDegrees;
}
/**
 * Convert decimal degrees back to surveyor `D.MMSS` notation.
 *
 * Rounds total seconds first so carry-over rolls cleanly into the next minute
 * or degree (for example, `45° 59' 59.99999"` becomes `46` instead of `45.5960`).
 *
 * Examples:
 * - `toDms(45.50416666666667)` → `45.3015`
 * - `toDms(-45.50416666666667)` → `-45.3015`
 * - `toDms(45 + 59 / 60 + 59.99999 / 3600)` → `46`
 */
export function toDms(decimalDegrees, secondDecimals = 4) {
    if (typeof decimalDegrees !== 'number' || !Number.isFinite(decimalDegrees)) {
        throw new Error(`toDms() expects a finite decimal degree number, got ${String(decimalDegrees)}.`);
    }
    if (!Number.isInteger(secondDecimals) || secondDecimals < 0 || secondDecimals > 10) {
        throw new Error(`toDms() secondDecimals must be an integer between 0 and 10, got ${String(secondDecimals)}.`);
    }
    const sign = decimalDegrees < 0 ? -1 : 1;
    const abs = Math.abs(decimalDegrees);
    // Step 1: Round total seconds upfront so 59.99999" carries cleanly into minutes/degrees
    const scale = 10 ** secondDecimals;
    const roundedTotalSeconds = Math.round(abs * 3600 * scale) / scale;
    // Step 2: Decompose rounded total seconds into degrees, minutes, and seconds
    let degrees = Math.floor(roundedTotalSeconds / 3600 + 1e-12);
    let remainingSeconds = roundedTotalSeconds - degrees * 3600;
    let minutes = Math.floor(remainingSeconds / 60 + 1e-12);
    let seconds = Math.max(0, remainingSeconds - minutes * 60);
    // Guard against boundary carry-over from floating-point division
    if (seconds >= 60) {
        seconds -= 60;
        minutes += 1;
    }
    if (minutes >= 60) {
        minutes -= 60;
        degrees += 1;
    }
    const packed = degrees + minutes / 100 + seconds / 10000;
    if (packed === 0) {
        return 0;
    }
    // Strip trailing IEEE 754 representation dust (e.g. 45.301500000000004 -> 45.3015)
    return sign * Number(packed.toFixed(secondDecimals + 4));
}
