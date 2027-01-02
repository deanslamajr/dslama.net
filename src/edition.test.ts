import { toEdition } from './edition';

it('counts a volume per year and a number per day', () => {
  expect(toEdition('2027-01-01')).toEqual({
    date: '2027-01-01',
    longDate: 'Friday, 1 January 2027',
    volume: 'XXVII',
    number: 1,
  });
  expect(toEdition('2028-12-31')).toEqual({
    date: '2028-12-31',
    longDate: 'Sunday, 31 December 2028',
    volume: 'XXVIII',
    number: 366,
  });
  expect(toEdition('2049-03-01')).toMatchObject({ volume: 'XLIX', number: 60 });
});

it('gives no edition without a valid date', () => {
  expect(toEdition(undefined)).toBeUndefined();
  expect(toEdition('')).toBeUndefined();
  expect(toEdition('2027-13-01')).toBeUndefined();
});
