import { isLocalTime, type LocalTime } from '@/domain/dates';
import { checkText, tooLong, type FieldErrors } from '@/domain/forms';
import { dateOf, isRecord, textOf } from '@/domain/stored';
import { LIMITS } from '@/features/events/domain/validation';

export interface AppSettings {
  companyName: string;
  whatsappGroupName: string;
  reminderTime: LocalTime;
  /** The first reminder comes this many days before the event. */
  reminderLeadDays: number;
  /** When the reminder time was last changed, or null while it is as it was at first. */
  remindersChangedAt: Date | null;
  eventCategories: string[];
}

export const MIN_LEAD_DAYS = 1;
export const MAX_LEAD_DAYS = 14;
const MAX_CATEGORIES = 30;
const MAX_NAME = 80;

/** The app can be used with these from the first start. */
export const DEFAULT_SETTINGS: AppSettings = {
  companyName: '',
  whatsappGroupName: '',
  reminderTime: '09:00',
  reminderLeadDays: 2,
  remindersChangedAt: null,
  eventCategories: [
    'Wedding',
    'Reception',
    'Birthday',
    'Corporate event',
    'Conference',
    'Exhibition',
    'Concert',
    'Other',
  ],
};

const isLeadDays = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) >= MIN_LEAD_DAYS && Number(value) <= MAX_LEAD_DAYS;

/** Reads the stored settings. The default takes the place of anything that is missing or damaged. */
export function readSettings(data: unknown): AppSettings {
  if (!isRecord(data)) return DEFAULT_SETTINGS;
  const reminderTime = textOf(data.reminderTime);
  const categories = Array.isArray(data.eventCategories) ? data.eventCategories.map(textOf).filter(Boolean) : [];
  return {
    companyName: textOf(data.companyName),
    whatsappGroupName: textOf(data.whatsappGroupName),
    reminderTime: isLocalTime(reminderTime) ? reminderTime : DEFAULT_SETTINGS.reminderTime,
    reminderLeadDays: isLeadDays(data.reminderLeadDays) ? data.reminderLeadDays : DEFAULT_SETTINGS.reminderLeadDays,
    remindersChangedAt: dateOf(data.remindersChangedAt),
    eventCategories: categories.length > 0 ? categories : DEFAULT_SETTINGS.eventCategories,
  };
}

/** Removes accidental spaces around the texts before they are stored. */
export function trimSettings(settings: AppSettings): AppSettings {
  return {
    ...settings,
    companyName: settings.companyName.trim(),
    whatsappGroupName: settings.whatsappGroupName.trim(),
    eventCategories: settings.eventCategories.map((category) => category.trim()),
  };
}

export function validateSettings(settings: AppSettings): FieldErrors<AppSettings> {
  const errors: FieldErrors<AppSettings> = {};
  checkText(errors, settings, 'companyName', MAX_NAME);
  checkText(errors, settings, 'whatsappGroupName', MAX_NAME);
  if (!isLocalTime(settings.reminderTime)) errors.reminderTime = 'Choose a time.';
  if (!isLeadDays(settings.reminderLeadDays)) {
    errors.reminderLeadDays = `Choose a number of days from ${MIN_LEAD_DAYS} to ${MAX_LEAD_DAYS}.`;
  }
  const categories = settings.eventCategories.map((category) => category.trim());
  if (categories.length === 0) errors.eventCategories = 'Add at least one category.';
  else if (categories.length > MAX_CATEGORIES) errors.eventCategories = `Use ${MAX_CATEGORIES} categories or fewer.`;
  else if (categories.some((category) => category.length > LIMITS.category)) {
    errors.eventCategories = tooLong(LIMITS.category);
  } else if (new Set(categories.map((category) => category.toLowerCase())).size !== categories.length) {
    errors.eventCategories = 'Two categories have the same name.';
  }
  return errors;
}
