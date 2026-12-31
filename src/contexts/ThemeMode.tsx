import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  DARK_QUERY,
  readShownMode,
  readStoredMode,
  showMode,
  storeMode,
  systemMode,
  ThemeMode,
} from './modePreference';
import { limitMode, useSkin } from './Skin';

type ThemeModeValue = { mode: ThemeMode; toggle: () => void };

const ThemeModeContext = createContext<ThemeModeValue | undefined>(undefined);

export const useThemeMode = (): ThemeModeValue => {
  const value = useContext(ThemeModeContext);
  if (value === undefined) {
    throw new Error('useThemeMode must be used within a ThemeModeProvider');
  }
  return value;
};

type Props = { children: ReactNode };

// <html data-mode> holds the mode. The boot script sets it on load and
// setSkin when the skin changes. This provider follows it, and it writes it only
// for the toggle and for a change of the system setting. The server always
// renders light, and the browser reads the mode in an effect, so hydration
// matches.
export const ThemeModeProvider = ({ children }: Props): React.JSX.Element => {
  const { skin } = useSkin();
  const [mode, setMode] = useState<ThemeMode>('light');

  // Skins read the mode from <html data-mode>, the editor from the state.
  const applyMode = useCallback(
    (preferred: ThemeMode | null) => {
      const next = limitMode(skin, preferred);
      showMode(next);
      setMode(next);
    },
    [skin]
  );

  useEffect(() => {
    setMode(readShownMode() || 'light');
  }, [skin]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = () => {
      if (!readStoredMode()) applyMode(systemMode());
    };
    // Safari before 14 has only addListener.
    query.addListener(onChange);
    return () => query.removeListener(onChange);
  }, [applyMode]);

  const toggle = useCallback(() => {
    const next = mode === 'dark' ? 'light' : 'dark';
    storeMode(next);
    applyMode(next);
  }, [applyMode, mode]);

  return (
    <ThemeModeContext.Provider value={{ mode, toggle }}>
      {children}
    </ThemeModeContext.Provider>
  );
};
