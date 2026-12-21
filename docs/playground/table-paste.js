/**
 * Resilient Excel / spreadsheet paste parser and TSV copy formatter.
 *
 * Pure ES2022 browser module with zero external dependencies and zero Node APIs.
 * Uses subpath-safe relative ESM import into `docs/lib/index.js` for D.MMSS bearings.
 */

import { dms } from '../lib/index.js';

// Strict finite-number pattern used after optional unit/comma stripping.
// Rejects trailing junk like "12abc" that parseFloat() would silently accept.
//
// Subpattern breakdown:
// - ^[+-]?            : optional leading plus or minus sign
// - (?:\d+\.?\d*|\.\d+) : integer/decimal (e.g. "10", "10.5", "10.", ".5")
// - (?:[eE][+-]?\d+)? : optional scientific notation exponent (e.g. "1e-4")
// - $                 : must match the entire cleaned string
const STRICT_NUMBER_REGEX = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

// Common trailing measurement units stripped from numeric/bearing cells.
//
// Subpattern breakdown:
// - \s*                        : optional whitespace before the unit
// - (?:°|deg(?:rees)?|mm|cm|km|m|ft|%) : supported unit symbols (longest first)
// - $                          : anchored to end of trimmed string
const TRAILING_UNIT_REGEX = /\s*(?:°|deg(?:rees)?|mm|cm|km|m|ft|%)$/i;

// Thousands-separator commas inside numbers like "1,234.56".
//
// Subpattern breakdown:
// - (?<=\d),(?=\d{3}(?:\D|$)) : comma preceded by a digit and followed by 3 digits
const THOUSANDS_COMMA_REGEX = /(?<=\d),(?=\d{3}(?:\D|$))/g;

// True/false tokens accepted for `boolean` columns.
const TRUE_TOKENS = new Set(['true', 'yes', 'y', '1']);
const FALSE_TOKENS = new Set(['false', 'no', 'n', '0']);

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Detect whether a single line is tab-separated, comma-separated, or whitespace-separated. */
function detectLineDelimiter(line) {
  if (line.includes('\t')) {
    return 'tab';
  }
  if (line.includes(',')) {
    return 'comma';
  }
  return 'whitespace';
}

/** Detect the dominant delimiter across pasted text for summary metadata. */
function detectDelimiter(nonEmptyLines) {
  if (nonEmptyLines.some((line) => line.includes('\t'))) {
    return 'tab';
  }
  if (nonEmptyLines.some((line) => line.includes(','))) {
    return 'comma';
  }
  return 'whitespace';
}

/**
 * Parse one CSV line, preserving commas inside double-quoted fields and
 * unescaping doubled quotes (`""` -> `"`).
 */
function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

/** Split a single line into trimmed cell strings using the detected delimiter. */
function splitRow(line, delimiter) {
  if (delimiter === 'tab') {
    return line.split('\t').map((cell) => cell.trim());
  }
  if (delimiter === 'comma') {
    return splitCsvLine(line);
  }

  // Prefer 2+ spaces/tabs when present so multi-word station names survive;
  // otherwise split on any run of whitespace.
  const trimmed = line.trim();
  if (/\s{2,}/.test(trimmed)) {
    return trimmed.split(/\s{2,}/).map((cell) => cell.trim());
  }
  return trimmed.split(/\s+/);
}

/** Return true if every cell in the split row is empty. */
function isEmptyCells(cells) {
  return cells.every((cell) => cell === '');
}

/**
 * Clean a raw numeric string (optional thousands-comma & unit stripping)
 * and return a finite number, or `null` when it is not a valid number.
 */
function tryParseNumber(rawValue, stripUnits = true) {
  let cleaned = rawValue.trim();
  if (cleaned === '') {
    return null;
  }

  if (stripUnits) {
    cleaned = cleaned.replace(TRAILING_UNIT_REGEX, '').trim();
    cleaned = cleaned.replace(THOUSANDS_COMMA_REGEX, '');
  }

  if (!STRICT_NUMBER_REGEX.test(cleaned)) {
    return null;
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Decide whether the first non-empty row looks like a header row.
 * Returns true when the schema has numeric/bearing columns and none of those
 * present cells in row 1 parse as numbers.
 */
function looksLikeHeaderRow(cells, columns) {
  let checkedNumeric = 0;
  let parsedNumeric = 0;

  for (let i = 0; i < columns.length; i += 1) {
    const col = columns[i];
    if (col.type !== 'number' && col.type !== 'bearing') {
      continue;
    }
    const raw = cells[i] ?? '';
    if (raw === '') {
      continue;
    }
    checkedNumeric += 1;
    if (tryParseNumber(raw, col.stripUnits !== false) !== null) {
      parsedNumeric += 1;
    }
  }

  return checkedNumeric > 0 && parsedNumeric === 0;
}

/** Replace tabs/newlines inside an exported TSV cell so columns stay aligned in Excel. */
function sanitizeTsvCell(value) {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  return String(value).replace(/[\t\r\n]+/g, ' ');
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Parse text pasted from Excel, Google Sheets, CSV, or plain text into typed rows.
 *
 * Examples:
 * parseTablePaste('From\tTo\tDist\r\nA\tB\t100.5\t\r\n', {
 *   columns: [
 *     { key: 'from', type: 'string' },
 *     { key: 'to', type: 'string' },
 *     { key: 'distance', type: 'number', min: 0 },
 *   ],
 * })
 * // → { rows: [{ from: 'A', to: 'B', distance: 100.5 }], errors: [], delimiter: 'tab', skippedHeader: true }
 *
 * Schema options:
 * - `columns` (Array): Column specs `{ key, label?, type?, required?, defaultValue?, dmsMode?, stripUnits?, min?, max? }`
 * - `dmsMode` (boolean): Default `D.MMSS` parsing mode for `bearing` columns (default: `false`)
 * - `delimiter` ('tab' | 'comma' | 'whitespace'): Force a delimiter instead of auto-detecting
 * - `skipHeader` ('auto' | boolean): Skip the header row automatically, always, or never (default: `'auto'`)
 *
 * @param {string} rawText - Raw pasted text from a spreadsheet or CSV
 * @param {Object} schema - Column definitions and parser options
 * @returns {{ rows: Array<Object>, errors: Array<{ rowNumber: number, column: string, rawValue: string, message: string }>, delimiter: 'tab' | 'comma' | 'whitespace', skippedHeader: boolean }}
 */
export function parseTablePaste(rawText, schema) {
  const columns = Array.isArray(schema?.columns) ? schema.columns : [];
  if (typeof rawText !== 'string' || rawText.trim() === '') {
    return {
      rows: [],
      errors: [],
      delimiter: schema?.delimiter ?? 'tab',
      skippedHeader: false,
    };
  }

  // Step 1: Normalize line endings (Windows CRLF / old Mac CR -> LF) and keep non-blank lines.
  const normalizedLines = rawText.replace(/\r\n?/g, '\n').split('\n');
  const candidateLines = normalizedLines.filter((line) => line.trim() !== '');
  const delimiter = schema?.delimiter ?? detectDelimiter(candidateLines);

  // Step 2: Split each line and drop rows that are empty after splitting (e.g. "\t\t\t").
  // When no explicit delimiter is forced, detect delimiter per line so mixed pastes
  // (e.g. Excel tab rows plus a manually typed comma or space row) parse cleanly.
  const nonEmptyEntries = [];
  for (let i = 0; i < candidateLines.length; i += 1) {
    const line = candidateLines[i];
    const lineDelimiter = schema?.delimiter ?? detectLineDelimiter(line);
    const cells = splitRow(line, lineDelimiter);
    if (!isEmptyCells(cells)) {
      nonEmptyEntries.push(cells);
    }
  }

  if (nonEmptyEntries.length === 0) {
    return { rows: [], errors: [], delimiter, skippedHeader: false };
  }

  // Step 3: Optionally detect and skip the header row.
  const skipHeaderOption = schema?.skipHeader ?? 'auto';
  const skippedHeader =
    skipHeaderOption === true ||
    (skipHeaderOption === 'auto' && looksLikeHeaderRow(nonEmptyEntries[0], columns));
  const startIndex = skippedHeader ? 1 : 0;

  // Step 4: Parse each data row against the schema, collecting row-level errors instead of throwing.
  const rows = [];
  const errors = [];

  for (let entryIndex = startIndex; entryIndex < nonEmptyEntries.length; entryIndex += 1) {
    const cells = nonEmptyEntries[entryIndex];
    const rowNumber = entryIndex + 1; // 1-based non-empty line number (matches spreadsheet view)
    const parsedRow = {};
    let rowHasError = false;

    for (let colIndex = 0; colIndex < columns.length; colIndex += 1) {
      const col = columns[colIndex];
      const colType = col.type ?? 'string';
      const colLabel = col.label ?? col.key;
      const isRequired = col.required !== false;
      const rawValue = (cells[colIndex] ?? '').trim();

      if (rawValue === '') {
        if (isRequired && col.defaultValue === undefined) {
          errors.push({
            rowNumber,
            column: col.key,
            rawValue,
            message: `Row ${rowNumber}: "${colLabel}" is missing a value.`,
          });
          rowHasError = true;
        } else {
          parsedRow[col.key] = col.defaultValue;
        }
        continue;
      }

      if (colType === 'string') {
        parsedRow[col.key] = rawValue;
        continue;
      }

      if (colType === 'boolean') {
        const lower = rawValue.toLowerCase();
        if (TRUE_TOKENS.has(lower)) {
          parsedRow[col.key] = true;
        } else if (FALSE_TOKENS.has(lower)) {
          parsedRow[col.key] = false;
        } else {
          errors.push({
            rowNumber,
            column: col.key,
            rawValue,
            message: `Row ${rowNumber}: "${colLabel}" expected yes/no or true/false, got "${rawValue}".`,
          });
          rowHasError = true;
        }
        continue;
      }

      // Numeric and bearing columns share strict finite-number parsing.
      const stripUnits = col.stripUnits !== false;
      let numericValue = tryParseNumber(rawValue, stripUnits);
      if (numericValue === null) {
        errors.push({
          rowNumber,
          column: col.key,
          rawValue,
          message: `Row ${rowNumber}: "${colLabel}" must be a number, got "${rawValue}".`,
        });
        rowHasError = true;
        continue;
      }

      // For bearing columns, convert D.MMSS -> decimal degrees when dmsMode is enabled.
      const useDmsMode = colType === 'bearing' && (col.dmsMode ?? schema?.dmsMode ?? false);
      if (useDmsMode) {
        try {
          numericValue = dms(numericValue);
        } catch (err) {
          errors.push({
            rowNumber,
            column: col.key,
            rawValue,
            message: `Row ${rowNumber}: "${colLabel}" is not a valid D.MMSS bearing (${err.message}).`,
          });
          rowHasError = true;
          continue;
        }
      }

      if (typeof col.min === 'number' && numericValue < col.min) {
        errors.push({
          rowNumber,
          column: col.key,
          rawValue,
          message: `Row ${rowNumber}: "${colLabel}" must be at least ${col.min}, got ${numericValue}.`,
        });
        rowHasError = true;
        continue;
      }

      if (typeof col.max === 'number' && numericValue > col.max) {
        errors.push({
          rowNumber,
          column: col.key,
          rawValue,
          message: `Row ${rowNumber}: "${colLabel}" must be at most ${col.max}, got ${numericValue}.`,
        });
        rowHasError = true;
        continue;
      }

      parsedRow[col.key] = numericValue;
    }

    if (!rowHasError) {
      rows.push(parsedRow);
    }
  }

  return { rows, errors, delimiter, skippedHeader };
}

/**
 * Format headers and rows as Excel-ready tab-separated text (TSV).
 *
 * Examples:
 * formatTsv(['From', 'To', 'Distance'], [['A', 'B', 100.5]])
 * // → 'From\tTo\tDistance\nA\tB\t100.5'
 *
 * formatTsv(['id', 'east'], [{ id: 'A', east: 100 }])
 * // → 'id\teast\nA\t100'
 *
 * @param {Array<string>} headers - Column header names
 * @param {Array<Array<unknown> | Object>} rows - Data rows as arrays or objects keyed by header name
 * @returns {string} Tab-separated text safe to paste into Excel or Google Sheets
 */
export function formatTsv(headers, rows) {
  const safeHeaders = Array.isArray(headers) ? headers.map(sanitizeTsvCell) : [];
  const safeRows = Array.isArray(rows) ? rows : [];
  const lines = [safeHeaders.join('\t')];

  for (let i = 0; i < safeRows.length; i += 1) {
    const row = safeRows[i];
    if (Array.isArray(row)) {
      lines.push(row.map(sanitizeTsvCell).join('\t'));
    } else if (row && typeof row === 'object') {
      lines.push(headers.map((key) => sanitizeTsvCell(row[key])).join('\t'));
    }
  }

  return lines.join('\n');
}

// Pure modifier keys that should not cancel an armed Escape-to-leave-field state.
const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta']);

/** Shared user-facing keyboard accessibility hint for calculator textareas. */
export const TAB_KEY_HINT_TEXT = 'Tab inserts a tab · press Esc then Tab to leave';

/**
 * Make pressing `Tab` inside a textarea insert a literal tab character (`\t`)
 * while preserving WCAG 2.1.2 keyboard navigation via an `Escape` → `Tab` release hatch.
 *
 * Behavior:
 * - Normal mode: plain `Tab` prevents default focus change, replaces `selectionStart..selectionEnd`
 *   with `\t`, places the caret immediately after the tab, and dispatches a bubbling `input` event.
 * - Modified `Tab` (`Shift+Tab`, `Ctrl+Tab`, `Alt+Tab`, `Meta+Tab`) is never intercepted.
 * - Escape hatch: pressing `Escape` arms a one-shot release flag so the very next `Tab` or
 *   `Shift+Tab` leaves the textarea normally; any other non-modifier keydown or `blur` re-arms
 *   Tab insertion.
 *
 * @param {HTMLTextAreaElement} textarea - Target calculator textarea element
 */
export function enableTabKeyInTextarea(textarea) {
  let escapeTabArmed = false;

  textarea.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      escapeTabArmed = true;
      return;
    }

    if (event.key === 'Tab') {
      // Allow Shift/Ctrl/Alt/Meta+Tab and one-shot Escape->Tab through to the browser.
      if (escapeTabArmed || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) {
        escapeTabArmed = false;
        return;
      }

      event.preventDefault();
      const start = textarea.selectionStart ?? textarea.value.length;
      const end = textarea.selectionEnd ?? start;
      const nextValue = `${textarea.value.slice(0, start)}\t${textarea.value.slice(end)}`;
      textarea.value = nextValue;
      textarea.setSelectionRange(start + 1, start + 1);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    // Any regular typing key cancels the pending Escape hatch so Tab inserts tabs again.
    if (!MODIFIER_KEYS.has(event.key)) {
      escapeTabArmed = false;
    }
  });

  textarea.addEventListener('blur', () => {
    escapeTabArmed = false;
  });
}
