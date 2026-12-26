import { daysBetween, isLocalDate, type LocalDate } from '@/domain/dates';
import { isRecord, textOf } from '@/domain/stored';

import { reminderId, type Reminder } from './plan';

/** What is known about whether this phone lets reminders through. The app itself cannot see that. */
export interface PhoneCheck {
  /** The day of the last reminder that somebody saw, or empty. */
  seenOn: LocalDate | '';
  /** The ID of a reminder that did not appear. The question comes again after the next one. */
  missed: string;
  hasTested: boolean;
}

export const UNCHECKED: PhoneCheck = { seenOn: '', missed: '', hasTested: false };

/** Phones can begin to hold an app back much later. Samsung does so after 16 days in which nobody opened it. */
const DAYS_TRUSTED = 14;

export const isTrusted = ({ seenOn, missed }: PhoneCheck) => seenOn !== '' && missed === '';

/** The past reminder to ask about. `past` starts with the latest one. */
export function reminderToAskAbout([latest]: Reminder[], { seenOn, missed }: PhoneCheck): Reminder | null {
  if (!latest || reminderId(latest) === missed) return null;
  return seenOn === '' || daysBetween(seenOn, latest.date) > DAYS_TRUSTED ? latest : null;
}

export function readCheck(data: unknown): PhoneCheck {
  if (!isRecord(data)) return UNCHECKED;
  const seenOn = textOf(data.seenOn);
  return { seenOn: isLocalDate(seenOn) ? seenOn : '', missed: textOf(data.missed), hasTested: data.hasTested === true };
}
