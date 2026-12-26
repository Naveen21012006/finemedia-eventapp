import { isOutdated, newLog, readLog, readMessageState, type MessageLog } from './log';

const minute = (value: number) => new Date(Date.UTC(2027, 0, 14, 9, value));
const log = (id: string, changes: Partial<MessageLog> = {}): MessageLog => ({
  ...newLog(id, 'text now', minute(0)),
  ...changes,
});

const handedOver = { channel: 'whatsapp' as const, handedOverAt: minute(1) };
const posted = { ...handedOver, markedSentAt: minute(2) };

test('nothing has happened yet', () => {
  expect(readMessageState([], 'text now')).toEqual({
    toAskAbout: null,
    posted: null,
    shared: null,
    reusable: null,
  });
});

test('prepared but not handed over: nothing to ask, and the record is used again', () => {
  const state = readMessageState([log('a')], 'text now');
  expect(state).toMatchObject({ toAskAbout: null, shared: null });
  expect(state.reusable?.id).toBe('a');
});

test('handed over: asks, and does not count it as posted', () => {
  const state = readMessageState([log('a', handedOver)], 'text now');
  expect(state.toAskAbout?.id).toBe('a');
  expect(state.shared?.id).toBe('a');
  expect(state.posted).toBeNull();
});

test('marked as sent: nothing to ask, and sharing again makes a new record', () => {
  const state = readMessageState([log('a', posted)], 'text now');
  expect(state).toMatchObject({ toAskAbout: null, reusable: null });
  expect(state.posted?.id).toBe('a');
});

test.each([
  ['the text is the same', 'text now', null, false],
  ['the text has changed', 'new text', null, true],
  ['the event was confirmed before it was shared', 'text now', minute(0), false],
  // In between, the group may have heard that the event is cancelled.
  ['the event was confirmed again afterwards', 'text now', minute(9), true],
] as const)('when %s', (_case, text, confirmedAt, outdated) => {
  expect(isOutdated(log('a', posted), text, confirmedAt)).toBe(outdated);
});

test('a record with an older text is not used again', () => {
  expect(readMessageState([log('a', handedOver)], 'new text').reusable).toBeNull();
});

test('only the newest record counts for the question, whatever the order', () => {
  const older = log('old', handedOver);
  const newer = log('new', { ...posted, preparedAt: minute(5) });
  for (const logs of [
    [older, newer],
    [newer, older],
  ]) {
    const state = readMessageState(logs, 'text now');
    expect(state.toAskAbout).toBeNull();
    expect(state.posted?.id).toBe('new');
  }
});

test('a stored record is read back as it was, and never as more than it was', () => {
  for (const record of [log('a'), log('b', handedOver), log('c', posted)]) {
    expect(readLog(JSON.parse(JSON.stringify(record)))).toEqual(record);
  }
  expect(readLog({ ...log('a'), preparedAt: '2027-01-14T09:00:00Z', markedSentAt: 'yes' })?.markedSentAt).toBeNull();
  for (const damaged of [null, 'text', {}, { preparedAt: 'soon' }]) expect(readLog(damaged)).toBeNull();
});
