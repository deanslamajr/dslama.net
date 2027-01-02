/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { SkinProvider, useSkin } from './Skin';
import { ThemeModeProvider, useThemeMode } from './ThemeMode';

jest.mock('../generated/skins.json', () => ({
  defaultSkin: 'house',
  skins: [
    { id: 'house', modes: ['light', 'dark'], stylesheet: '/house.css' },
    { id: 'test-dark', modes: ['dark'], stylesheet: '/test-dark.css' },
  ],
}));

const { dataset } = document.documentElement;
let setSkin: (id: string) => void;
let changeSystem: (isDark: boolean) => void;

const Probe = () => {
  setSkin = useSkin().setSkin;
  const { mode, look, toggle } = useThemeMode();
  return (
    <button type="button" data-probe-look={look} onClick={toggle}>
      {mode}
    </button>
  );
};

// The boot script sets the skin and the mode before React starts.
const renderProbe = (skin: string, mode: string, look = 'default') => {
  dataset.skin = skin;
  dataset.mode = mode;
  dataset.look = look;
  return render(
    <SkinProvider>
      <ThemeModeProvider>
        <Probe />
      </ThemeModeProvider>
    </SkinProvider>
  );
};

const expectMode = (mode: string) => {
  expect(screen.getByRole('button').textContent).toBe(mode);
  expect(dataset.mode).toBe(mode);
};

const changeSkin = (skin: string) => {
  act(() => setSkin(skin));
  fireEvent.load(
    document.querySelector(`link[data-skin-css="${skin}"]`) as Element
  );
};

beforeEach(() => {
  window.localStorage.clear();
  document.head.innerHTML = '';
  let isDark = false;
  const listeners = new Set<() => void>();
  window.matchMedia = jest.fn((query: string) => ({
    get matches() {
      return query.includes(isDark ? 'dark' : 'light');
    },
    addListener: (listener: () => void) => listeners.add(listener),
    removeListener: (listener: () => void) => listeners.delete(listener),
  })) as unknown as typeof window.matchMedia;
  changeSystem = next => {
    isDark = next;
    act(() => listeners.forEach(listener => listener()));
  };
});

it('keeps the mode of the boot script', () => {
  renderProbe('house', 'dark');
  expectMode('dark');
});

it('never writes another mode on load', async () => {
  const modes: (string | undefined)[] = [];
  const observer = new MutationObserver(() => modes.push(dataset.mode));
  dataset.skin = 'test-dark';
  dataset.mode = 'dark';
  observer.observe(document.documentElement, { attributes: true });
  await act(async () => {
    renderProbe('test-dark', 'dark');
  });
  observer.disconnect();

  expectMode('dark');
  expect(modes.every(mode => mode === 'dark')).toBe(true);
});

it('stores the toggled mode', () => {
  renderProbe('house', 'dark');
  fireEvent.click(screen.getByRole('button'));

  expectMode('light');
  expect(window.localStorage.getItem('themeMode')).toBe('light');
});

it('follows a system change until the visitor chooses', () => {
  renderProbe('house', 'light');
  changeSystem(true);
  expectMode('dark');

  fireEvent.click(screen.getByRole('button'));
  changeSystem(false);
  changeSystem(true);
  expectMode('light');
});

const expectLook = (look: string) => {
  expect(screen.getByRole('button').dataset.probeLook).toBe(look);
  expect(dataset.look).toBe(look);
};

it('changes the look with the toggle only', () => {
  renderProbe('house', 'light');
  changeSystem(true);
  expectLook('default');
  expect(window.localStorage.getItem('look')).toBeNull();

  fireEvent.click(screen.getByRole('button'));
  expectLook('alternate');
  expect(window.localStorage.getItem('look')).toBe('alternate');

  changeSystem(false);
  changeSystem(true);
  changeSkin('test-dark');
  changeSkin('house');
  expectLook('alternate');

  fireEvent.click(screen.getByRole('button'));
  expectLook('default');
  expect(window.localStorage.getItem('look')).toBe('default');
});

it('keeps the look of the boot script, also where it equals the system setting', () => {
  renderProbe('house', 'dark', 'alternate');
  changeSystem(true);
  expectLook('alternate');
  fireEvent.click(screen.getByRole('button'));
  expectLook('default');
});

it('keeps the mode of a one-mode skin and follows a skin change', () => {
  renderProbe('house', 'light');
  changeSkin('test-dark');
  expectMode('dark');
  changeSystem(true);
  changeSystem(false);
  expectMode('dark');

  changeSkin('house');
  expectMode('light');
});

it('still toggles when storage throws', () => {
  const setItem = jest
    .spyOn(Storage.prototype, 'setItem')
    .mockImplementation(() => {
      throw new Error('blocked');
    });
  renderProbe('house', 'light');
  fireEvent.click(screen.getByRole('button'));

  expectMode('dark');
  setItem.mockRestore();
});
