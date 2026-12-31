export type ThemeMode = 'light' | 'dark';

// scripts/skin-boot.template.js uses the same key.
const STORAGE_KEY = 'themeMode';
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
