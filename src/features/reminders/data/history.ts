import { readAll, write } from '@/services/store';

import { readCheck, type PhoneCheck } from '../domain/check';
import { readReminder, type Reminder } from '../domain/plan';

const load = (id: string): unknown => readAll('reminders').find((document) => document.id === id)?.data;
const save = (id: string, data: unknown) => write([{ collection: 'reminders', id, data }]);

/** The planned reminders and the past ones of the last days. */
export function loadReminders(): Reminder[] {
  const data = load('all');
  return Array.isArray(data) ? data.map(readReminder).filter((reminder) => reminder !== null) : [];
}

export const saveReminders = (reminders: Reminder[]) => save('all', reminders);

export const loadCheck = () => readCheck(load('check'));

export const saveCheck = (check: PhoneCheck) => save('check', check);
