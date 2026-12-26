import { AppError } from './errors';
import { readAll, replaceAll, write } from './store';

const event = (id: string, name: string) => ({ collection: 'events' as const, id, data: { name } });

beforeEach(() => {
  replaceAll([event('A', 'Gala'), event('B', 'Wedding'), { collection: 'messages', id: 'A', data: [1] }]);
  jest.spyOn(console, 'warn').mockReturnValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

const names = () => readAll('events').map(({ id, data }) => `${id} ${(data as { name: string }).name}`);

test('keeps collections apart', () => {
  expect(names()).toEqual(['A Gala', 'B Wedding']);
  expect(readAll('messages')).toEqual([{ collection: 'messages', id: 'A', data: [1] }]);
  expect(readAll('settings')).toEqual([]);
});

test('storing again under the same ID replaces the document', () => {
  write([event('A', 'Gala dinner')]);
  expect(names().sort()).toEqual(['A Gala dinner', 'B Wedding']);
});

test('stores and deletes in one step', () => {
  write([event('C', 'Concert')], [event('A', ''), { collection: 'messages', id: 'A' }]);
  expect(names()).toEqual(['B Wedding', 'C Concert']);
  expect(readAll('messages')).toEqual([]);
});

test.each([
  ['a change', () => write([event('C', 'Concert'), broken], [event('A', '')])],
  ['a restored backup', () => replaceAll([event('C', 'Concert'), broken])],
])('when %s fails halfway, everything stays as it was', (_what, change) => {
  expect(change).toThrow(AppError);
  expect(names()).toEqual(['A Gala', 'B Wedding']);
});

/** JSON cannot hold this value, so storing it fails. */
const broken = { collection: 'events' as const, id: 'X', data: 1n };

test('one unreadable document does not hide the others', () => {
  const parse = jest.spyOn(JSON, 'parse').mockImplementationOnce(() => {
    throw new SyntaxError('damaged');
  });
  expect(readAll('events').map(({ data }) => data)).toEqual([null, { name: 'Wedding' }]);
  parse.mockRestore();
});
