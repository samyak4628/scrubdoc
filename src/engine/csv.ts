export interface ParsedCSVCell {
  value: string;
  /** Maps each character index k in `value` to its exact character index in the raw CSV string. */
  rawCharIndices: number[];
}

export interface ParsedCSV {
  rows: string[][];
  cellsWithOffsets: ParsedCSVCell[][];
  lineEnding: '\r\n' | '\n';
}

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, embedded commas,
 * escaped quotes (""), multi-line quoted cells, and exact raw character offset mapping.
 */
export function parseCSV(input: string): ParsedCSV {
  let detectedLineEnding: '\r\n' | '\n' | null = null;
  const rows: string[][] = [];
  const cellsWithOffsets: ParsedCSVCell[][] = [];

  let currentRow: string[] = [];
  let currentOffsetRow: ParsedCSVCell[] = [];
  let currentCell = '';
  let currentIndices: number[] = [];
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        currentIndices.push(i);
        i++; // skip escaped quote
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
        currentIndices.push(i);
      }
    } else {
      if (ch === '"' && currentCell.length === 0) {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentCell);
        currentOffsetRow.push({ value: currentCell, rawCharIndices: currentIndices });
        currentCell = '';
        currentIndices = [];
      } else if (ch === '\r' && next === '\n') {
        if (!detectedLineEnding) detectedLineEnding = '\r\n';
        currentRow.push(currentCell);
        currentOffsetRow.push({ value: currentCell, rawCharIndices: currentIndices });
        rows.push(currentRow);
        cellsWithOffsets.push(currentOffsetRow);
        currentRow = [];
        currentOffsetRow = [];
        currentCell = '';
        currentIndices = [];
        i++;
      } else if (ch === '\n' || ch === '\r') {
        if (!detectedLineEnding) detectedLineEnding = '\n';
        currentRow.push(currentCell);
        currentOffsetRow.push({ value: currentCell, rawCharIndices: currentIndices });
        rows.push(currentRow);
        cellsWithOffsets.push(currentOffsetRow);
        currentRow = [];
        currentOffsetRow = [];
        currentCell = '';
        currentIndices = [];
      } else {
        currentCell += ch;
        currentIndices.push(i);
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    currentOffsetRow.push({ value: currentCell, rawCharIndices: currentIndices });
    rows.push(currentRow);
    cellsWithOffsets.push(currentOffsetRow);
  }

  return { rows, cellsWithOffsets, lineEnding: detectedLineEnding ?? '\n' };
}

/**
 * Escapes a single CSV field according to RFC-4180.
 */
export function escapeCSVField(field: string): string {
  if (/[",\r\n]/.test(field)) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

/**
 * Serializes a 2D array of strings back into a valid CSV string.
 */
export function serializeCSV(rows: string[][], lineEnding: '\r\n' | '\n' = '\n'): string {
  return rows.map((row) => row.map(escapeCSVField).join(',')).join(lineEnding);
}
