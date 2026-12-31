/**
 * @jest-environment jsdom
 */
import React from 'react';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';

import { useSkin } from '../../contexts/Skin';
import { SkinPicker } from './SkinPicker';

jest.mock('../../contexts/Skin', () => ({ useSkin: jest.fn() }));

const skin = (id: string, name: string, year: number) => ({
  id,
  name,
  year,
  era: `Era of ${name}`,
});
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

it('gives each item the era and the year of its skin', () => {
  const items = Array.from(
    renderNav().querySelectorAll<HTMLElement>('li.skin-picker-item')
  );
  expect(items.map(({ dataset }) => [dataset.era, dataset.year])).toEqual([
    ['Era of House', '2026'],
    ['Era of Terminal', '1984'],
    ['Era of Homepage', '1997'],
  ]);
});

it('has a button that names the active skin and opens the panel', () => {
  const nav = renderNav();
  const button = screen.getByRole('button', { name: 'skin Terminal' });
  const panel = nav.querySelector('.skin-picker-panel') as HTMLElement;
  expect(button.className).toBe('skin-picker-button');
  expect(button.getAttribute('popovertarget')).toBe(panel.id);
  expect(panel.getAttribute('popover')).toBe('auto');
  expect(panel.querySelector('ul.skin-picker-list')).not.toBeNull();
});

it('marks the active skin only', () => {
  renderNav();
  expect(
    screen.getAllByRole('link').map(link => link.getAttribute('aria-current'))
  ).toEqual([null, 'true', null]);
});

// jsdom has no popovers.
const mockHidePopover = (nav: HTMLElement) => {
  const hidePopover = jest.fn();
  Object.assign(nav.querySelector('.skin-picker-panel') as HTMLElement, {
    hidePopover,
  });
  return hidePopover;
};

it('changes the skin on a click without a page load, and closes', () => {
  const hidePopover = mockHidePopover(renderNav());
  const link = screen.getByRole('link', { name: 'Homepage' });
  const click = createEvent.click(link);
  fireEvent(link, click);
  expect(click.defaultPrevented).toBe(true);
  expect(setSkin).toHaveBeenCalledWith('homepage');
  expect(hidePopover).toHaveBeenCalledTimes(1);
});

it('closes when the focus leaves the picker, not when it moves inside', () => {
  const nav = renderNav();
  const hidePopover = mockHidePopover(nav);
  const button = screen.getByRole('button');
  fireEvent.blur(button, { relatedTarget: screen.getAllByRole('link')[0] });
  fireEvent.blur(button);
  expect(hidePopover).not.toHaveBeenCalled();
  fireEvent.blur(button, { relatedTarget: document.body });
  expect(hidePopover).toHaveBeenCalledTimes(1);
});

it('leaves a click for a new tab to the browser', () => {
  const hidePopover = mockHidePopover(renderNav());
  const link = screen.getByRole('link', { name: 'Homepage' });
  const click = createEvent.click(link, { metaKey: true });
  fireEvent(link, click);
  expect(click.defaultPrevented).toBe(false);
  expect(setSkin).not.toHaveBeenCalled();
  expect(hidePopover).not.toHaveBeenCalled();
});
