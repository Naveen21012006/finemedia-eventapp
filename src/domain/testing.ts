import type { LocalMoment } from './dates';

/** For tests: `at('2027-01-14 09:00')` */
export function at(text: string): LocalMoment {
  const [date = '', time = ''] = text.split(' ');
  return { date, time };
}
