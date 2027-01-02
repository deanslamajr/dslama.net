import React from 'react';
import { createPortal } from 'react-dom';
import { Grommet } from 'grommet';

import { useThemeMode } from '../contexts/ThemeMode';
import defaultTheme from '../defaultTheme';

type EditorRootProps = { full?: boolean; children: React.ReactNode };

// The editor (the modals and the login page) keeps Grommet and its own look in
// every skin, so it renders outside .site.
export const EditorRoot: React.FC<EditorRootProps> = ({ full, children }) => {
  const { mode } = useThemeMode();
  return (
    <Grommet full={full} theme={defaultTheme} themeMode={mode}>
      {children}
    </Grommet>
  );
};

// Renders a modal as a sibling of the site. Mount it only in the browser.
export const EditorPortal: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // Grommet's modal layer hides only its own root from the keyboard and from
  // screen readers, and the site is not in it.
  React.useEffect(() => {
    const site = document.querySelector('.site');
    site?.setAttribute('inert', '');
    return () => site?.removeAttribute('inert');
  }, []);

  return createPortal(<EditorRoot>{children}</EditorRoot>, document.body);
};
