import { at } from '@/domain/testing';

import { isTrusted, readCheck, reminderToAskAbout, UNCHECKED } from './check';
import { reminderId, type Reminder } from './plan';

const reminder = (moment: string): Reminder => ({ ...at(moment), title: 'x', body: '' });
const [today, yesterday] = [reminder('2027-01-15 09:00'), reminder('2027-01-14 09:00')];

test('asks about the latest reminder until one was seen', () => {
  expect(reminderToAskAbout([], UNCHECKED)).toBeNull();
  expect(reminderToAskAbout([today, yesterday], UNCHECKED)).toBe(today);
  expect(reminderToAskAbout([today, yesterday], { ...UNCHECKED, seenOn: '2027-01-14' })).toBeNull();
});

test('after "No", asks again only about the next one', () => {
  const check = { ...UNCHECKED, missed: reminderId(yesterday) };
  expect(reminderToAskAbout([yesterday], check)).toBeNull();
  expect(reminderToAskAbout([today, yesterday], check)).toBe(today);
  expect(isTrusted({ ...check, seenOn: '2027-01-01' })).toBe(false);
});

test('asks again when the last one was seen long ago, because phones change their mind', () => {
  expect(reminderToAskAbout([today], { ...UNCHECKED, seenOn: '2027-01-01' })).toBeNull();
  expect(reminderToAskAbout([today], { ...UNCHECKED, seenOn: '2026-12-31' })).toBe(today);
});

test('is read back as it was stored, and starts from nothing when it is damaged', () => {
  const check = { seenOn: '2027-01-14', missed: '2027-01-15 09:00', hasTested: true };
  expect(readCheck(JSON.parse(JSON.stringify(check)))).toEqual(check);
  for (const damaged of [undefined, null, [], { seenOn: true, missed: 5, hasTested: 'yes' }]) {
    expect(readCheck(damaged)).toEqual(UNCHECKED);
  }
});
