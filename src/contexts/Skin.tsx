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
import { keepPlace } from './keepPlace';
import {
  readShownMode,
  readStoredMode,
  showMode,
  systemMode,
  ThemeMode,
} from './modePreference';

export type Skin = {
  id: string;
  name: string;
  era: string;
  year: number;
  modes: ThemeMode[];
  // The names of the default and the alternate look, if the skin has them.
  looks?: string[];
  status: 'draft' | 'frozen';
  stylesheet: string;
};

// scripts/build-skins.js checked these values.
const skins = manifest.skins as Skin[];

const findSkin = (id: string | null | undefined): Skin | undefined =>
  skins.find(skin => skin.id === id);

const defaultSkin = findSkin(manifest.defaultSkin) as Skin;

// scripts/skin-boot.template.js uses the same key and the same mode rule.
const SKIN_KEY = 'skin';
const LINK_SELECTOR = 'link[data-skin-css]';
const URL_PARAMETER = /([?&]skin=)[^&#]*/;

const storeSkin = (id: string) => {
  try {
    window.localStorage.setItem(SKIN_KEY, id);
  } catch (error) {
    // The choice then lasts only until the page reloads.
  }
};

// The boot script prefers ?skin= over the stored skin. If the URL names a skin,
// name the new one there, so that a reload keeps it. Next keeps the URL in the
// history state too, and it goes back to that one.
const updateUrl = (id: string) => {
  const { hash, pathname, search } = window.location;
  if (!URL_PARAMETER.test(search)) return;
  const rename = (url: string) => url.replace(URL_PARAMETER, `$1${id}`);
  const { state } = window.history;
  window.history.replaceState(
    typeof state?.as === 'string' && typeof state.url === 'string'
      ? { ...state, as: rename(state.as), url: rename(state.url) }
      : state,
    '',
    `${pathname}${rename(search)}${hash}`
  );
};

const rememberSkin = (id: string) => {
  storeSkin(id);
  updateUrl(id);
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
  const { dataset } = document.documentElement;
  const previous = findSkin(dataset.skin);
  // A skin with one mode forces the shown mode, so only a skin with both shows
  // what the visitor prefers.
  const shown = previous && hasModeToggle(previous) ? readShownMode() : null;
  showMode(limitMode(next, readStoredMode() || shown || systemMode()));
  dataset.skin = next.id;
  dataset.modes = String(next.modes.length);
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
      rememberSkin(next.id);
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
      keepPlace(() => {
        document.querySelectorAll(LINK_SELECTOR).forEach(other => {
          if (other !== link) other.remove();
        });
        applySkin(next);
      });
      rememberSkin(next.id);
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
