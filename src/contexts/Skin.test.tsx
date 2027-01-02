/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { hasModeToggle, limitMode, SkinProvider, useSkin } from './Skin';

jest.mock('../generated/skins.json', () => {
  const skin = (id: string, modes: string[]) => ({
    id,
    name: id,
    era: 'Test era',
    year: 2000,
    modes,
    status: 'draft',
    stylesheet: `/skins/${id}/skin.css?v=1`,
  });
  return {
    defaultSkin: 'house',
    baseStylesheet: null,
    skins: [
      skin('house', ['light', 'dark']),
      skin('test-dark', ['dark']),
      skin('test-light', ['light']),
    ],
  };
});

const root = document.documentElement;
let setSkin: (id: string) => void;

const Probe = () => {
  const value = useSkin();
  setSkin = value.setSkin;
  return <p>{`${value.skin.id} of ${value.skins.length}`}</p>;
};

const app = (
  <SkinProvider>
    <Probe />
  </SkinProvider>
);

const links = () =>
  Array.from(document.querySelectorAll('link')).map(link =>
    link.getAttribute('href')
  );

// The state that the boot script leaves.
const boot = (skin: string, mode: string) => {
  root.dataset.skin = skin;
  root.dataset.mode = mode;
  document.head.innerHTML =
    '<link rel="stylesheet" href="/skins/base.css">' +
    `<link rel="stylesheet" href="/skins/${skin}/skin.css?v=1" data-skin-css="${skin}">`;
};

// jsdom does not load stylesheets.
const finish = (skin: string, event: 'load' | 'error' = 'load') =>
  fireEvent[event](
    document.querySelector(`link[data-skin-css="${skin}"]`) as Element
  );

const change = (skin: string) => {
  act(() => setSkin(skin));
  finish(skin);
};

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  boot('house', 'light');
});

afterEach(() => jest.restoreAllMocks());

it('hydrates the default skin, then shows the skin of the boot script', () => {
  boot('test-dark', 'dark');
  const consoleError = jest.spyOn(console, 'error').mockImplementation();
  const container = document.createElement('div');
  document.body.appendChild(container);
  // What the server renders: it knows only the default skin.
  container.innerHTML = '<p>house of 3</p>';

  const { unmount } = render(app, { container, hydrate: true });
  expect(container.textContent).toBe('test-dark of 3');
  expect(consoleError).not.toHaveBeenCalled();
  unmount();
  container.remove();
});

it('changes the skin when the new stylesheet is ready', () => {
  render(app);
  act(() => setSkin('test-dark'));
  expect(root.dataset.skin).toBe('house');
  expect(links()).toHaveLength(3);

  finish('test-dark');
  expect(root.dataset.skin).toBe('test-dark');
  expect(root.dataset.mode).toBe('dark');
  expect(screen.getByText('test-dark of 3')).toBeTruthy();
  expect(links()).toEqual(['/skins/base.css', '/skins/test-dark/skin.css?v=1']);
  expect(window.localStorage.getItem('skin')).toBe('test-dark');
  expect(window.localStorage.getItem('themeMode')).toBeNull();
});

it('goes back to the stored mode after a one-mode skin', () => {
  window.localStorage.setItem('themeMode', 'light');
  render(app);
  change('test-dark');
  expect(root.dataset.mode).toBe('dark');
  expect(root.dataset.modes).toBe('1');
  change('house');
  expect(root.dataset.mode).toBe('light');
  expect(root.dataset.modes).toBe('2');
});

it('keeps the shown mode when the new skin has it', () => {
  boot('house', 'dark');
  render(app);
  change('test-dark');
  expect(root.dataset.mode).toBe('dark');
  change('test-light');
  expect(root.dataset.mode).toBe('light');
});

it('keeps the old skin when the stylesheet does not load', () => {
  render(app);
  act(() => setSkin('test-dark'));
  finish('test-dark', 'error');

  expect(root.dataset.skin).toBe('house');
  expect(links()).toEqual(['/skins/base.css', '/skins/house/skin.css?v=1']);
  expect(window.localStorage.getItem('skin')).toBeNull();
});

it('uses only the latest of two quick choices', () => {
  render(app);
  act(() => setSkin('test-dark'));
  change('test-light');

  expect(root.dataset.skin).toBe('test-light');
  expect(links()).toEqual([
    '/skins/base.css',
    '/skins/test-light/skin.css?v=1',
  ]);
});

it('names the new skin in a URL that names a skin', () => {
  const url = '/posts?a=1%202&skin=house&b=2';
  window.history.replaceState({ as: url, url, key: 'k' }, '', `${url}#main`);
  render(app);
  change('test-dark');

  const changed = '/posts?a=1%202&skin=test-dark&b=2';
  const { pathname, search, hash } = window.location;
  expect(`${pathname}${search}${hash}`).toBe(`${changed}#main`);
  expect(window.history.state).toEqual({ as: changed, url: changed, key: 'k' });
});

it('does not add a skin to a URL without one', () => {
  window.history.replaceState(null, '', '/posts?a=1');
  render(app);
  change('test-dark');
  expect(window.location.search).toBe('?a=1');
});

it('ignores an unknown id', () => {
  render(app);
  act(() => setSkin('nope'));
  expect(root.dataset.skin).toBe('house');
  expect(links()).toHaveLength(2);
});

it('still changes the skin when storage throws', () => {
  const blocked = () => {
    throw new Error('blocked');
  };
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  render(app);
  change('test-dark');
  expect(root.dataset.skin).toBe('test-dark');
});

it('shows the mode toggle only for a skin with both modes', () => {
  expect(hasModeToggle({ modes: ['light', 'dark'] })).toBe(true);
  expect(hasModeToggle({ modes: ['dark'] })).toBe(false);
  expect(limitMode({ modes: ['light', 'dark'] }, 'dark')).toBe('dark');
  expect(limitMode({ modes: ['dark'] }, 'light')).toBe('dark');
  expect(limitMode({ modes: ['light', 'dark'] }, null)).toBe('light');
});
