import { AppError, isDamaged, messageOf } from './errors';

test('a message that was written for people is shown', () => {
  expect(messageOf(new AppError('This event has been deleted.'))).toBe('This event has been deleted.');
});

test.each([new Error('INTERNAL DETAILS'), 'INTERNAL DETAILS', null, undefined])('%p shows no details', (error) => {
  expect(messageOf(error)).toBe('Something went wrong. Please try again.');
});

test.each([
  ['file is not a database', true],
  ['Error code 11: database disk image is malformed', true],
  ['malformed database schema (documents)', true],
  ['Error code 13: database or disk is full', false],
])('"%s" means a broken file: %p', (words, damaged) => {
  expect(isDamaged(new Error(words))).toBe(damaged);
});
