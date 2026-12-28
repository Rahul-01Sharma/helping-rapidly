import type { TableColumn } from '../tables/data-table/data-table';

/**
 * Sorting helpers shared by every page that uses <app-data-table>.
 *
 * - toSortField(): maps a column to the field name the API expects (server-side sorting).
 * - sortRows():    sorts an in-memory array (client-side sorting / fallback for the rows already loaded).
 */

const EMPTY_TEXT = /^(—|-|â€”|n\/a|na|unknown|not provided|none)?$/i;
const DMY = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?)?/i;
const NUMERIC = /^[₹$€£\s]*(-?\d[\d,]*(?:\.\d+)?)\s*(?:%|sqft|items?|mins?|minutes?|days?|hrs?)?$/i;

/** Backend field for a column (falls back to the column's own name). */
export function toSortField(columns: TableColumn[], active: string): string {
  return columns.find((c) => c.columnDef === active)?.sortField ?? active;
}

function normalize(value: any): number | string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number') return Number.isNaN(value) ? null : value;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.getTime();

  let text = String(value);
  if (text.includes('<')) text = text.replace(/<[^>]*>/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  if (EMPTY_TEXT.test(text)) return null;

  const dmy = DMY.exec(text);
  if (dmy) {
    let hours = Number(dmy[4] ?? 0);
    const meridiem = dmy[7]?.toLowerCase();
    if (meridiem === 'pm' && hours < 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
    return Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]), hours, Number(dmy[5] ?? 0), Number(dmy[6] ?? 0));
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    const time = Date.parse(text);
    if (!Number.isNaN(time)) return time;
  }
  const numeric = NUMERIC.exec(text);
  if (numeric) return Number(numeric[1].replace(/,/g, ''));

  return text.toLowerCase();
}

function columnValue(column: TableColumn, row: any): number | string | null {
  if (column.sortValue) return normalize(column.sortValue(row));
  const cell = column.cell(row);
  return normalize(column.isBadge ? cell?.text : cell);
}

/** Returns a sorted copy of `rows`. Empty values always go last. Direction '' keeps the original order. */
export function sortRows<T>(rows: T[], columns: TableColumn[], active: string, direction: string): T[] {
  const column = columns.find((c) => c.columnDef === active);
  if (!column || (direction !== 'asc' && direction !== 'desc')) return rows;
  const factor = direction === 'desc' ? -1 : 1;

  return rows
    .map((row, index) => ({ row, index, value: columnValue(column, row) }))
    .sort((a, b) => {
      if (a.value === null && b.value === null) return a.index - b.index;
      if (a.value === null) return 1;
      if (b.value === null) return -1;
      let result: number;
      if (typeof a.value === 'number' && typeof b.value === 'number') {
        result = a.value - b.value;
      } else {
        result = String(a.value).localeCompare(String(b.value), undefined, { numeric: true, sensitivity: 'base' });
      }
      return result !== 0 ? result * factor : a.index - b.index;
    })
    .map((entry) => entry.row);
}
