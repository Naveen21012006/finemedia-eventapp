/** Where a stored document belongs. */
export type Collection = 'events' | 'messages' | 'reminders' | 'settings';

export interface Key {
  collection: Collection;
  id: string;
}

export interface StoredDocument extends Key {
  data: unknown;
}

// Helpers for reading what was stored earlier, possibly by another version of the app or in a damaged backup.

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const textOf = (value: unknown): string => (typeof value === 'string' ? value : '');

export function dateOf(value: unknown): Date | null {
  const date = new Date(typeof value === 'string' ? value : NaN);
  return Number.isNaN(date.getTime()) ? null : date;
}
