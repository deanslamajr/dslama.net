/**
 * @jest-environment jsdom
 */
import React from 'react';
import {
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';

import { useSkin } from '../../contexts/Skin';
import { SkinPicker } from './SkinPicker';

jest.mock('../../contexts/Skin', () => ({ useSkin: jest.fn() }));

const skin = (id: string, name: string, era: string, year: number) => ({
  id,
  name,
  era,
  year,
});
const SKINS = [
  skin('terminal', 'Terminal', 'Before the web', 1984),
  skin('homepage', 'Homepage', 'Homepage era', 1997),
  skin('guestbook', 'Guestbook', 'Homepage era', 1996),
  skin('house', 'House', 'House', 2026),
];
const setSkin = jest.fn();

const useSkins = (activeId: string, skins = SKINS) =>
  jest.mocked(useSkin).mockReturnValue({
    skin: SKINS.find(({ id }) => id === activeId),
    skins,
    setSkin,
  } as unknown as ReturnType<typeof useSkin>);

beforeEach(() => {
  setSkin.mockClear();
  useSkins('terminal');
  process.env.NEXT_PUBLIC_SKIN_PICKER = '1';
});

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SKIN_PICKER;
});

const renderNav = () =>
  render(<SkinPicker />).container.querySelector(
    'nav.skin-picker'
  ) as HTMLElement;

// jsdom has no popovers.
const mockHidePopover = (nav: HTMLElement) => {
  const hidePopover = jest.fn();
  Object.assign(nav.querySelector('.skin-picker-panel') as HTMLElement, {
    hidePopover,
  });
  return hidePopover;
};

const button = (name: string) => screen.getByRole('button', { name });

it('renders an empty nav while it is off', () => {
  delete process.env.NEXT_PUBLIC_SKIN_PICKER;
  const nav = renderNav();
  expect(nav.getAttribute('aria-label')).toBe('skins');
  expect(nav.childNodes).toHaveLength(0);
});

it('has a button that names the active skin and opens the panel', () => {
  const nav = renderNav();
  const panel = nav.querySelector('.skin-picker-panel') as HTMLElement;
  const opener = button('skin Terminal');
  expect(opener.className).toBe('skin-picker-button');
  expect(opener.getAttribute('popovertarget')).toBe(panel.id);
  expect(panel.getAttribute('popover')).toBe('auto');
});

it('lists the house skin first, then one labelled list per era', () => {
  renderNav();
  const lists = screen.getAllByRole('list');
  expect(
    lists.map(list => [
      list.parentElement?.querySelector('.skin-picker-era')?.textContent,
      within(list)
        .getAllByRole('link')
        .map(link => link.textContent),
    ])
  ).toEqual([
    [undefined, ['House 2026']],
    ['Before the web', ['Terminal 1984']],
    ['Homepage era', ['Guestbook 1996', 'Homepage 1997']],
  ]);
  expect(screen.getByRole('list', { name: 'Homepage era' })).toBe(lists[2]);
  expect(lists[2].dataset.count).toBe('2');
  expect(lists[2].style.getPropertyValue('--n')).toBe('2');
  expect(
    within(lists[2])
      .getAllByRole('listitem')
      .map(({ dataset, style }) => [
        dataset.era,
        dataset.year,
        style.getPropertyValue('--i'),
      ])
  ).toEqual([
    ['Homepage era', '1996', '0'],
    ['Homepage era', '1997', '1'],
  ]);
});

it('gives each link the hooks of the contract and marks the active skin', () => {
  renderNav();
  const links = screen.getAllByRole('link');
  expect(links[0].getAttribute('href')).toBe('?skin=house');
  expect(links[0].className).toBe('skin-picker-link');
  expect(links[0].dataset.kind).toBe('skin');
  expect(links[0].dataset.skinId).toBe('house');
  expect(links.map(link => link.getAttribute('aria-current'))).toEqual([
    null,
    'true',
    null,
    null,
  ]);
});

it('changes the skin on a click without a page load, and closes', () => {
  const hidePopover = mockHidePopover(renderNav());
  const link = screen.getByRole('link', { name: 'Homepage 1997' });
  const click = createEvent.click(link);
  fireEvent(link, click);
  expect(click.defaultPrevented).toBe(true);
  expect(setSkin).toHaveBeenCalledWith('homepage');
  expect(hidePopover).toHaveBeenCalledTimes(1);
});

it('leaves a click for a new tab to the browser', () => {
  const hidePopover = mockHidePopover(renderNav());
  const link = screen.getByRole('link', { name: 'Homepage 1997' });
  const click = createEvent.click(link, { metaKey: true });
  fireEvent(link, click);
  expect(click.defaultPrevented).toBe(false);
  expect(setSkin).not.toHaveBeenCalled();
  expect(hidePopover).not.toHaveBeenCalled();
});

it('closes when the focus leaves the picker, not when it moves inside', () => {
  const nav = renderNav();
  const hidePopover = mockHidePopover(nav);
  const opener = button('skin Terminal');
  fireEvent.blur(opener, { relatedTarget: screen.getAllByRole('link')[0] });
  fireEvent.blur(opener);
  expect(hidePopover).not.toHaveBeenCalled();
  fireEvent.blur(opener, { relatedTarget: document.body });
  expect(hidePopover).toHaveBeenCalledTimes(1);
});

it('steps through the order of the panel', () => {
  renderNav();
  fireEvent.click(button('previous skin'));
  expect(setSkin).toHaveBeenLastCalledWith('house');
});

it('goes on from a skin that still loads', () => {
  renderNav();
  fireEvent.click(button('next skin'));
  fireEvent.click(button('next skin'));
  fireEvent.click(button('next skin'));
  expect(setSkin.mock.calls).toEqual([['guestbook'], ['homepage'], ['house']]);
});

it('picks another skin at random', () => {
  renderNav();
  for (let count = 0; count < 20; count += 1) {
    fireEvent.click(button('random skin'));
  }
  expect(setSkin).toHaveBeenCalledTimes(20);
  expect(setSkin).not.toHaveBeenCalledWith('terminal');
});

it('has no step buttons for one skin', () => {
  useSkins('house', [SKINS[3]]);
  renderNav();
  expect(
    screen.queryByRole('button', { name: /(previous|next|random) skin/ })
  ).toBeNull();
});
