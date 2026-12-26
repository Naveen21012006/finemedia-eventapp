import { DEFAULT_SETTINGS, readSettings, trimSettings, validateSettings, type AppSettings } from './settings';

const settings: AppSettings = { ...DEFAULT_SETTINGS, companyName: 'Bright Events', whatsappGroupName: 'Team' };

test('the app can be used with the defaults from the first start', () => {
  expect(validateSettings(DEFAULT_SETTINGS)).toEqual({});
  expect(validateSettings(settings)).toEqual({});
});

test.each([
  ['companyName', 'x'.repeat(81)],
  ['whatsappGroupName', 'x'.repeat(81)],
  ['reminderTime', '24:00'],
  ['reminderTime', ''],
  ['reminderLeadDays', 0],
  ['reminderLeadDays', 15],
  ['reminderLeadDays', 1.5],
  ['eventCategories', []],
  ['eventCategories', ['Wedding', 'wedding ']],
  ['eventCategories', ['x'.repeat(41)]],
  ['eventCategories', Array.from({ length: 31 }, (_, index) => `Category ${index}`)],
])('refuses %s = %p', (field, value) => {
  expect(validateSettings({ ...settings, [field]: value })).toHaveProperty(field);
});

test('spaces around texts are removed before saving', () => {
  const typed = { ...settings, companyName: ' Bright Events ', eventCategories: ['Gala ', ' Wedding'] };
  expect(trimSettings(typed)).toEqual({ ...settings, eventCategories: ['Gala', 'Wedding'] });
});

describe('reading stored settings', () => {
  test('gives back exactly what was stored', () => {
    const changes = {
      reminderTime: '07:45',
      reminderLeadDays: 5,
      remindersChangedAt: new Date('2027-01-12T08:00:00Z'),
    };
    const stored = { ...settings, ...changes, eventCategories: ['Gala'] };
    expect(readSettings(JSON.parse(JSON.stringify(stored)))).toEqual(stored);
  });

  test('uses the defaults before anything was stored', () => {
    for (const nothing of [undefined, null, 'text', []]) expect(readSettings(nothing)).toEqual(DEFAULT_SETTINGS);
  });

  test('a damaged value falls back to its default, so reminders always have a time', () => {
    const damaged = { ...settings, reminderTime: 9, reminderLeadDays: '2', eventCategories: [7, ''] };
    expect(readSettings(damaged)).toEqual(settings);
  });
});
