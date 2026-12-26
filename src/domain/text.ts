/** What a notification says. */
export interface Message {
  title: string;
  body: string;
}

/** Android shows about ten lines of an opened notification and cuts off the rest without a word. */
export const MAX_LINES = 8;
const MAX_NAME = 60;

/** Shortens by whole characters, so an emoji is never cut in half. */
export function clip(text: string, limit: number): string {
  const characters = Array.from(text);
  return characters.length <= limit ? text : `${characters.slice(0, limit - 1).join('')}…`;
}

export const clipName = (name: string) => clip(name, MAX_NAME);

/** "1 event", "3 events" */
export function countOf(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** Joins the lines of a notification and says how many it left out. */
export function joinLines(lines: string[]): string {
  if (lines.length <= MAX_LINES) return lines.join('\n');
  const shown = lines.slice(0, MAX_LINES - 1);
  return [...shown, `and ${lines.length - shown.length} more`].join('\n');
}
