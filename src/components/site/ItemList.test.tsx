/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render } from '@testing-library/react';

import { Item, ItemList, ItemTitle } from './ItemList';

const item = (id: string, date: number | null, length = 10): Item => ({
  id,
  date,
  text: 'x'.repeat(length),
  body: <p>{id}</p>,
});

const renderItems = (items: Item[]) => {
  const { container } = render(<ItemList items={items} />);
  return {
    list: container.querySelector('ol.items') as HTMLElement,
    rows: Array.from(container.querySelectorAll<HTMLElement>('li.item')),
  };
};

it('numbers the items and counts the list', () => {
  const { list, rows } = renderItems([
    item('a', Date.UTC(2021, 2, 4)),
    item('b', Date.UTC(2020, 5, 12)),
    item('c', Date.UTC(2022, 4, 2)),
  ]);

  expect(list.dataset.count).toBe('3');
  expect(list.style.getPropertyValue('--n')).toBe('3');
  expect(list.dataset.latest).toBe('2 May 2022');
  expect(rows.map(row => row.style.getPropertyValue('--i'))).toEqual([
    '0',
    '1',
    '2',
  ]);
});

it('renders an empty list with a zero count and no latest date', () => {
  const { list } = renderItems([]);

  expect(list.outerHTML).toBe(
    '<ol class="items" data-count="0" style="--n: 0;"></ol>'
  );
});

it('marks the first item of each run of years', () => {
  const { rows } = renderItems([
    item('a', Date.UTC(2021, 2, 4)),
    item('b', Date.UTC(2021, 0, 4)),
    item('no date', null),
    item('c', Date.UTC(2021, 0, 1)),
    item('d', Date.UTC(2020, 10, 1)),
  ]);

  expect(rows.map(row => row.dataset.firstOfYear)).toEqual([
    '',
    undefined,
    undefined,
    undefined,
    '',
  ]);
  expect(rows.map(row => row.dataset.year)).toEqual([
    '2021',
    '2021',
    undefined,
    '2021',
    '2020',
  ]);
  expect(rows[0].dataset.month).toBe('03');
});

it('sets data-length from the main text', () => {
  const { rows } = renderItems(
    [139, 140, 419, 420].map(length => item(`${length}`, null, length))
  );

  expect(rows.map(row => row.dataset.length)).toEqual([
    'short',
    'medium',
    'medium',
    'long',
  ]);
});

it('links a title only to an allowed URL', () => {
  const { container, rerender } = render(
    <ItemTitle title="t" url="https://www.Example.org/a" kind="post" />
  );
  const link = container.querySelector('a');
  expect(link?.dataset.host).toBe('example.org');
  expect(link?.rel).toBe('noopener noreferrer');

  rerender(<ItemTitle title="t" url="javascript:alert(1)" kind="post" />);
  expect(container.innerHTML).toBe('<h2 class="item-title">t</h2>');
});
