/**
 * @jest-environment jsdom
 */
import React from 'react';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';

import { useSkin } from '../../contexts/Skin';
import { SkinPicker } from './SkinPicker';

jest.mock('../../contexts/Skin', () => ({ useSkin: jest.fn() }));

const skin = (id: string, name: string, year: number) => ({ id, name, year });
const setSkin = jest.fn();

beforeEach(() => {
  setSkin.mockClear();
  jest.mocked(useSkin).mockReturnValue({
    skin: skin('terminal', 'Terminal', 1984),
    skins: [
      skin('terminal', 'Terminal', 1984),
      skin('homepage', 'Homepage', 1997),
      skin('house', 'House', 2026),
    ],
    setSkin,
  } as unknown as ReturnType<typeof useSkin>);
  process.env.NEXT_PUBLIC_SKIN_PICKER = '1';
});

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SKIN_PICKER;
});

const renderNav = () =>
  render(<SkinPicker />).container.querySelector(
    'nav.skin-picker'
  ) as HTMLElement;

it('renders an empty nav while it is off', () => {
  delete process.env.NEXT_PUBLIC_SKIN_PICKER;
  const nav = renderNav();
  expect(nav.getAttribute('aria-label')).toBe('skins');
  expect(nav.childNodes).toHaveLength(0);
});

it('lists the house skin first, then the others by year', () => {
  const nav = renderNav();
  const list = nav.querySelector('ul.skin-picker-list') as HTMLElement;
  expect(list.dataset.count).toBe('3');
  expect(list.style.getPropertyValue('--n')).toBe('3');

  const items = Array.from(list.querySelectorAll('li.skin-picker-item'));
  expect(
    items.map(item => (item as HTMLElement).style.getPropertyValue('--i'))
  ).toEqual(['0', '1', '2']);

  const links = screen.getAllByRole('link');
  expect(links.map(link => link.textContent)).toEqual([
    'House',
    'Terminal',
    'Homepage',
  ]);
  expect(links[0].getAttribute('href')).toBe('?skin=house');
  expect(links[0].className).toBe('skin-picker-link');
  expect(links[0].dataset.kind).toBe('skin');
  expect(links[0].dataset.skinId).toBe('house');
});

it('marks the active skin only', () => {
  renderNav();
  expect(
    screen.getAllByRole('link').map(link => link.getAttribute('aria-current'))
  ).toEqual([null, 'true', null]);
});

it('changes the skin on a click without a page load', () => {
  renderNav();
  const link = screen.getByRole('link', { name: 'Homepage' });
  const click = createEvent.click(link);
  fireEvent(link, click);
  expect(click.defaultPrevented).toBe(true);
  expect(setSkin).toHaveBeenCalledWith('homepage');
});

it('leaves a click for a new tab to the browser', () => {
  renderNav();
  const link = screen.getByRole('link', { name: 'Homepage' });
  const click = createEvent.click(link, { metaKey: true });
  fireEvent(link, click);
  expect(click.defaultPrevented).toBe(false);
  expect(setSkin).not.toHaveBeenCalled();
});
