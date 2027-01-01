/**
 * @jest-environment jsdom
 */
import fs from 'fs';
import path from 'path';

import { buildSkins } from '../scripts/build-skins';
import { createSkinsDir } from '../test/skins';

const root = document.documentElement;
let boot: () => void;
let bootWithoutDrafts: () => void;

const buildBoot = (drafts: boolean) => {
  const dir = createSkinsDir();
  buildSkins({ ...dir.options, drafts });
  const source = fs.readFileSync(
    path.join(dir.options.publicDir, 'skin-boot.js'),
    'utf8'
  );
  dir.remove();
  return new Function(source) as () => void;
};

beforeAll(() => {
  boot = buildBoot(true);
  bootWithoutDrafts = buildBoot(false);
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
  root.removeAttribute('data-modes');
  root.removeAttribute('data-look');
  mockSystem('light');
});

afterEach(() => jest.restoreAllMocks());

const run = (url = '/', script = boot) => {
  window.history.replaceState(null, '', url);
  script();
  const links = document.querySelectorAll('link[rel="stylesheet"]');
  expect(links).toHaveLength(1);
  return {
    skin: root.dataset.skin,
    mode: root.dataset.mode,
    modes: root.dataset.modes,
    href: links[0].getAttribute('href'),
  };
};

it('uses the house skin and the system setting by default', () => {
  mockSystem('dark');
  expect(run()).toEqual({
    skin: 'house',
    mode: 'dark',
    modes: '2',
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
  'ignores the unknown id %p in the URL and removes it from storage',
  id => {
    window.localStorage.setItem('skin', id);
    expect(run(`/?skin=${id}`).skin).toBe('house');
    expect(window.localStorage.getItem('skin')).toBeNull();
  }
);

it('falls back to the house skin for a draft that the build leaves out', () => {
  expect(run('/?skin=test-dark', bootWithoutDrafts).skin).toBe('house');
  expect(window.localStorage.getItem('skin')).toBeNull();

  document.head.innerHTML = '';
  window.localStorage.setItem('skin', 'test-dark');
  expect(run('/', bootWithoutDrafts)).toMatchObject({
    skin: 'house',
    href: expect.stringMatching(/^\/skins\/house\//),
  });
  expect(window.localStorage.getItem('skin')).toBeNull();
});

it('prefers the stored mode over the system setting', () => {
  window.localStorage.setItem('themeMode', 'dark');
  expect(run().mode).toBe('dark');
});

it('forces the mode of a one-mode skin and keeps the stored choice', () => {
  window.localStorage.setItem('themeMode', 'light');
  expect(run('/?skin=test-dark')).toMatchObject({ mode: 'dark', modes: '1' });
  expect(window.localStorage.getItem('themeMode')).toBe('light');
});

it('uses the first mode of the skin without a choice or a system setting', () => {
  mockSystem(null);
  expect(run().mode).toBe('light');
});

describe('the look', () => {
  const look = (url?: string) => {
    document.head.innerHTML = '';
    run(url);
    return root.dataset.look;
  };

  it.each(['light', 'dark'] as const)(
    'is the default one in a %s system without a choice, and stores nothing',
    system => {
      mockSystem(system);
      expect(look()).toBe('default');
      expect(window.localStorage.getItem('look')).toBeNull();
    }
  );

  it('keeps the stored look when the system setting changes', () => {
    window.localStorage.setItem('themeMode', 'dark');
    window.localStorage.setItem('look', 'alternate');
    expect(look()).toBe('alternate');
    mockSystem('dark');
    expect(look()).toBe('alternate');
    expect(look('/?skin=test-dark')).toBe('alternate');
  });

  it('comes from a mode that was stored before the look existed', () => {
    window.localStorage.setItem('themeMode', 'dark');
    expect(look()).toBe('alternate');
    mockSystem('dark');
    expect(look()).toBe('alternate');

    window.localStorage.removeItem('look');
    expect(look()).toBe('default');
  });

  it('ignores an unknown stored look', () => {
    window.localStorage.setItem('look', 'amber');
    expect(look()).toBe('default');
  });
});

it('still works when storage throws', () => {
  const blocked = () => {
    throw new Error('blocked');
  };
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);

  expect(run('/?skin=test-dark')).toMatchObject({
    skin: 'test-dark',
    mode: 'dark',
  });
});
