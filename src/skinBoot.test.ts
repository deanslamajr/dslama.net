/**
 * @jest-environment jsdom
 */
import fs from 'fs';
import path from 'path';

import { buildSkins } from '../scripts/build-skins';
import { createSkinsDir } from '../test/skins';

const root = document.documentElement;
let boot: () => void;

beforeAll(() => {
  const dir = createSkinsDir();
  buildSkins(dir.options);
  const source = fs.readFileSync(
    path.join(dir.options.publicDir, 'skin-boot.js'),
    'utf8'
  );
  dir.remove();
  boot = new Function(source) as () => void;
});

const mockSystem = (setting: 'light' | 'dark' | null) => {
  window.matchMedia = jest.fn((query: string) => ({
    matches: query === `(prefers-color-scheme: ${setting})`,
  })) as unknown as typeof window.matchMedia;
};

beforeEach(() => {
  window.localStorage.clear();
  document.head.innerHTML = '';
  root.removeAttribute('data-skin');
  root.removeAttribute('data-mode');
  mockSystem('light');
});

afterEach(() => jest.restoreAllMocks());

const run = (url = '/') => {
  window.history.replaceState(null, '', url);
  boot();
  const links = document.querySelectorAll('link[rel="stylesheet"]');
  expect(links).toHaveLength(1);
  return {
    skin: root.dataset.skin,
    mode: root.dataset.mode,
    href: links[0].getAttribute('href'),
  };
};

it('uses the house skin and the system setting by default', () => {
  mockSystem('dark');
  expect(run()).toEqual({
    skin: 'house',
    mode: 'dark',
    href: expect.stringMatching(/^\/skins\/house\/skin\.css\?v=/),
  });
  expect(window.localStorage.getItem('skin')).toBeNull();
});

it('prefers the URL parameter over the stored skin and stores it', () => {
  window.localStorage.setItem('skin', 'house');
  expect(run('/posts?a=1&skin=test-dark&b=2')).toMatchObject({
    skin: 'test-dark',
    href: expect.stringMatching(/^\/skins\/test-dark\/skin\.css\?v=/),
  });
  expect(window.localStorage.getItem('skin')).toBe('test-dark');
});

it('uses the stored skin', () => {
  window.localStorage.setItem('skin', 'test-dark');
  expect(run().skin).toBe('test-dark');
});

it.each(['nope', '', 'constructor', '%E0%A4%A', '../x', '"><script>'])(
  'ignores the unknown id %p in the URL and in storage',
  id => {
    window.localStorage.setItem('skin', id);
    expect(run(`/?skin=${id}`).skin).toBe('house');
    expect(window.localStorage.getItem('skin')).toBe(id);
  }
);

it('prefers the stored mode over the system setting', () => {
  window.localStorage.setItem('themeMode', 'dark');
  expect(run().mode).toBe('dark');
});

it('forces the mode of a one-mode skin and keeps the stored choice', () => {
  window.localStorage.setItem('themeMode', 'light');
  expect(run('/?skin=test-dark').mode).toBe('dark');
  expect(window.localStorage.getItem('themeMode')).toBe('light');
});

it('uses the first mode of the skin without a choice or a system setting', () => {
  mockSystem(null);
  expect(run().mode).toBe('light');
});

it('still works when storage throws', () => {
  const blocked = () => {
    throw new Error('blocked');
  };
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);

  expect(run('/?skin=test-dark')).toMatchObject({
    skin: 'test-dark',
    mode: 'dark',
  });
});
