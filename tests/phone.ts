import type { StoredDocument } from '@/domain/stored';
import type { AppEvent } from '@/features/events/domain/event';
import { DEFAULT_SETTINGS, type AppSettings } from '@/features/settings/domain/settings';
import { readEverything } from '@/features/start/state/start';
import { useClock } from '@/services/clock';
import { readAll, replaceAll } from '@/services/store';

import { at } from '@/domain/testing';

import { scheduled } from './stubs/alarms';

interface Content {
  events?: AppEvent[];
  settings?: Partial<AppSettings>;
  /** What the clock shows. */
  now?: string;
}

/** Gives a test a phone with exactly this on it, as if the app had just been started. */
export function phoneWith({ events = [], settings = {}, now = '2027-01-14 08:00' }: Content = {}): void {
  scheduled.clear();
  replaceAll([
    ...events.map((event): StoredDocument => ({ collection: 'events', id: event.id, data: event })),
    { collection: 'settings', id: 'app', data: { ...DEFAULT_SETTINGS, companyName: 'Blue Lantern', ...settings } },
  ]);
  readEverything();
  useClock.setState(at(now));
}

/** What the storage of the phone holds, by ID. */
export const stored = (collection: StoredDocument['collection']): Record<string, unknown> =>
  Object.fromEntries(readAll(collection).map(({ id, data }) => [id, data]));
