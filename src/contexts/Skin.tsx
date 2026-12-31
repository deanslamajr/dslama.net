import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import manifest from '../generated/skins.json';
import type { ThemeMode } from './ThemeMode';

export type Skin = {
  id: string;
  name: string;
  era: string;
  year: number;
  modes: ThemeMode[];
  status: 'draft' | 'frozen';
  stylesheet: string;
};

// scripts/build-skins.js checked these values.
const skins = manifest.skins as Skin[];

const findSkin = (id: string | null | undefined): Skin | undefined =>
  skins.find(skin => skin.id === id);

const defaultSkin = findSkin(manifest.defaultSkin) as Skin;

// scripts/skin-boot.template.js uses the same keys and the same mode rule.
const SKIN_KEY = 'skin';
const MODE_KEY = 'themeMode';
const LINK_SELECTOR = 'link[data-skin-css]';

const isMode = (value: unknown): value is ThemeMode =>
  value === 'light' || value === 'dark';

// Storage can be missing or throw, for example in a private window.
const readStoredMode = (): ThemeMode | null => {
  try {
    const value = window.localStorage.getItem(MODE_KEY);
    return isMode(value) ? value : null;
  } catch (error) {
    return null;
  }
};

const storeSkin = (id: string) => {
  try {
    window.localStorage.setItem(SKIN_KEY, id);
  } catch (error) {
    // The choice then lasts only until the page reloads.
  }
};

const systemMode = (): ThemeMode | null => {
  if (!window.matchMedia) return null;
  if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return null;
};

// The mode that a skin shows when the visitor prefers `preferred`.
export const limitMode = (
  skin: Pick<Skin, 'modes'>,
  preferred: ThemeMode | null
): ThemeMode =>
  preferred && skin.modes.includes(preferred) ? preferred : skin.modes[0];

export const hasModeToggle = (skin: Pick<Skin, 'modes'>): boolean =>
  skin.modes.length > 1;

const applySkin = (next: Skin) => {
  const root = document.documentElement;
  const previous = findSkin(root.dataset.skin);
  // A skin with one mode forces data-mode, so only a skin with both shows
  // what the visitor prefers.
  const shown =
    previous && hasModeToggle(previous) && isMode(root.dataset.mode)
      ? root.dataset.mode
      : null;
  root.dataset.mode = limitMode(
    next,
    readStoredMode() || shown || systemMode()
  );
  root.dataset.skin = next.id;
};

type SkinValue = {
  skin: Skin;
  skins: Skin[];
  setSkin: (id: string) => void;
};

const SkinContext = createContext<SkinValue | undefined>(undefined);

export const useSkin = (): SkinValue => {
  const value = useContext(SkinContext);
  if (value === undefined) {
    throw new Error('useSkin must be used within a SkinProvider');
  }
  return value;
};

// The server always renders the default skin. The boot script has already set
// the real one on <html>, and the effect reads it, so hydration matches.
export const SkinProvider = ({
  children,
}: {
  children: ReactNode;
}): React.JSX.Element => {
  const [skin, setActiveSkin] = useState(defaultSkin);
  const pendingLink = useRef<HTMLLinkElement | null>(null);

  useEffect(() => {
    setActiveSkin(
      findSkin(document.documentElement.dataset.skin) || defaultSkin
    );
  }, []);

  const setSkin = useCallback((id: string) => {
    const next = findSkin(id);
    if (!next) return;

    // The latest choice wins over one that still loads.
    pendingLink.current?.remove();
    pendingLink.current = null;

    if (document.documentElement.dataset.skin === next.id) {
      storeSkin(next.id);
      return;
    }

    // Change the skin when its stylesheet is ready, so the page never shows
    // without a style. If the stylesheet fails to load, the old skin stays.
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = next.stylesheet;
    link.dataset.skinCss = next.id;
    link.onload = () => {
      if (pendingLink.current !== link) return;
      pendingLink.current = null;
      document.querySelectorAll(LINK_SELECTOR).forEach(other => {
        if (other !== link) other.remove();
      });
      applySkin(next);
      storeSkin(next.id);
      setActiveSkin(next);
    };
    link.onerror = () => {
      if (pendingLink.current === link) pendingLink.current = null;
      link.remove();
    };
    pendingLink.current = link;
    document.head.appendChild(link);
  }, []);

  const value = useMemo(() => ({ skin, skins, setSkin }), [skin, setSkin]);

  return <SkinContext.Provider value={value}>{children}</SkinContext.Provider>;
};
