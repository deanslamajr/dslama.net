import { formatDate } from './dates';

// Volume I is 2001, so the volume is the year in the century.
const YEAR_BEFORE_VOLUME_ONE = 2000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const NUMERALS: [string, number][] = [
  ['C', 100],
  ['XC', 90],
  ['L', 50],
  ['XL', 40],
  ['X', 10],
  ['IX', 9],
  ['V', 5],
  ['IV', 4],
  ['I', 1],
];

const toRoman = (value: number): string => {
  let rest = value;
  let roman = '';
  NUMERALS.forEach(([numeral, worth]) => {
    while (rest >= worth) {
      roman += numeral;
      rest -= worth;
    }
  });
  return roman;
};

export type Edition = {
  date: string;
  longDate: string;
  volume: string;
  number: number;
};

// The build as an issue of a newspaper: one volume per year, one number per
// day. A date that is missing or not valid gives no edition.
export const toEdition = (date: string | undefined): Edition | undefined => {
  const time = Date.parse(`${date}T00:00:00Z`);
  if (!date || Number.isNaN(time)) return undefined;
  const day = new Date(time);
  const year = day.getUTCFullYear();
  return {
    date,
    longDate: `${WEEKDAYS[day.getUTCDay()]}, ${formatDate(time)}`,
    volume: toRoman(year - YEAR_BEFORE_VOLUME_ONE),
    number: (time - Date.UTC(year, 0, 1)) / DAY_MS + 1,
  };
};

// next.config.js sets the date, and the build writes it into the code. The
// server and the browser thus always have the same one.
export const buildEdition = toEdition(process.env.NEXT_PUBLIC_BUILD_DATE);
