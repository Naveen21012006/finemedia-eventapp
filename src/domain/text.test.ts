import { clip, countOf, joinLines, MAX_LINES } from './text';

test('a long text is cut between characters, never inside an emoji', () => {
  expect(clip('Wedding', 7)).toBe('Wedding');
  expect(clip('Weddings', 7)).toBe('Weddin…');
  expect(clip('🎉🎉🎉🎉', 3)).toBe('🎉🎉…');
});

test('counts are written like in a sentence', () => {
  expect([0, 1, 2].map((count) => countOf(count, 'event'))).toEqual(['0 events', '1 event', '2 events']);
});

test('a notification says how many lines it leaves out', () => {
  const lines = Array.from({ length: MAX_LINES }, (_, index) => `Event ${index + 1}`);
  expect(joinLines(lines).split('\n')).toEqual(lines);
  expect(joinLines([...lines, 'Event 9']).split('\n')).toEqual([...lines.slice(0, 7), 'and 2 more']);
});
