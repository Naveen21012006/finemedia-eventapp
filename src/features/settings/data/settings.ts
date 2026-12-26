import { readAll, write } from '@/services/store';

import { readSettings, type AppSettings } from '../domain/settings';

const ID = 'app';

export function loadSettings(): AppSettings {
  return readSettings(readAll('settings').find(({ id }) => id === ID)?.data);
}

export function storeSettings(settings: AppSettings): void {
  write([{ collection: 'settings', id: ID, data: settings }]);
}
