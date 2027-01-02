export type ThemeMode = 'light' | 'dark';

// A skin with two modes can show them as two looks, such as green and amber,
// that mean nothing like light and dark. The default look is what a visitor
// sees who never used the toggle. Each use of the toggle changes to the other
// one, and a change of the system setting does not.
export type Look = 'default' | 'alternate';

// scripts/skin-boot.template.js uses the same keys.
const STORAGE_KEY = 'themeMode';
const LOOK_KEY = 'look';
export const DARK_QUERY = '(prefers-color-scheme: dark)';
const LIGHT_QUERY = '(prefers-color-scheme: light)';

const isMode = (value: unknown): value is ThemeMode =>
  value === 'light' || value === 'dark';

// Storage can be missing or throw, for example in a private window.
export const readStoredMode = (): ThemeMode | null => {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isMode(value) ? value : null;
  } catch (error) {
    return null;
  }
};

export const storeMode = (mode: ThemeMode): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch (error) {
    // The choice then lasts only until the page reloads.
  }
};

export const storeLook = (look: Look): void => {
  try {
    window.localStorage.setItem(LOOK_KEY, look);
  } catch (error) {
    // The choice then lasts only until the page reloads.
  }
};

export const systemMode = (): ThemeMode | null => {
  if (!window.matchMedia) return null;
  if (window.matchMedia(DARK_QUERY).matches) return 'dark';
  return window.matchMedia(LIGHT_QUERY).matches ? 'light' : null;
};

// The mode that the page shows now. The boot script sets it before the first
// paint, so nothing here has to work it out again on load.
export const readShownMode = (): ThemeMode | null => {
  const { mode } = document.documentElement.dataset;
  return isMode(mode) ? mode : null;
};

export const showMode = (mode: ThemeMode): void => {
  document.documentElement.dataset.mode = mode;
};

// The boot script sets this one before the first paint too.
export const readShownLook = (): Look =>
  document.documentElement.dataset.look === 'alternate'
    ? 'alternate'
    : 'default';

export const showLook = (look: Look): void => {
  document.documentElement.dataset.look = look;
};
