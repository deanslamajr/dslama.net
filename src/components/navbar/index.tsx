import React from 'react';
import Link from 'next/link';

import { siteTitle } from '../../constants';
import { useState as useEditModeState } from '../../contexts/EditModeState';
import { hasModeToggle, useSkin } from '../../contexts/Skin';
import { useThemeMode } from '../../contexts/ThemeMode';
import {
  useFetchViewerQuery,
  useLogoutMutation,
} from '../../graphql/generated/ops';
import { cssVars } from '../site/cssVars';
import { Ornament } from '../site/Ornament';
import { PageName } from '../site/types';
import { parseInputFromConsole } from './parseInputFromConsole';

const NAV_PAGES: { name: PageName; href: string }[] = [
  { name: 'about', href: '/' },
  { name: 'posts', href: '/posts' },
  { name: 'projects', href: '/projects' },
  { name: 'readings', href: '/readings' },
];

const TitleButton: React.FC = () => {
  const [editModeState, updateEditMode] = useEditModeState();

  const toggleModalVisibility = () => {
    updateEditMode({
      ...editModeState,
      showModal: !editModeState.showModal,
      resolvedInputFromConsole: parseInputFromConsole(),
    });
  };

  return (
    <button
      type="button"
      className="site-title"
      data-title={siteTitle}
      aria-haspopup="dialog"
      onClick={toggleModalVisibility}>
      {siteTitle}
    </button>
  );
};

const LogoutButton: React.FC = () => {
  // Pages are static, so the viewer is known only in the browser.
  const { data } = useFetchViewerQuery({
    ssr: false,
    fetchPolicy: 'network-only',
  });
  const [logout] = useLogoutMutation({ refetchQueries: ['FetchViewer'] });

  return data?.viewer ? (
    <button
      type="button"
      className="site-logout"
      aria-label={`log out ${data.viewer.username}`}
      onClick={() => logout()}>
      logout
    </button>
  ) : null;
};

const ModeToggle: React.FC = () => {
  const { skin } = useSkin();
  const { mode, toggle } = useThemeMode();
  if (!hasModeToggle(skin)) return null;
  const target = mode === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      className="mode-toggle"
      data-target={target}
      aria-label={`switch to ${target} mode`}
      onClick={toggle}>
      <span className="mode-toggle-icon" aria-hidden="true" />
      <span className="mode-toggle-label">{target}</span>
    </button>
  );
};

export const Navbar: React.FC<{ pageName: PageName }> = ({ pageName }) => (
  <header className="site-head">
    <TitleButton />
    <LogoutButton />
    <ModeToggle />
    <nav className="site-nav" aria-label="pages">
      <ul
        className="site-nav-list"
        data-count={NAV_PAGES.length}
        style={cssVars({ '--n': NAV_PAGES.length })}>
        {NAV_PAGES.map(({ name, href }, index) => (
          <li
            key={name}
            className="site-nav-item"
            style={cssVars({ '--i': index })}>
            <Link
              className="site-nav-link"
              href={href}
              data-kind="nav"
              data-page={name}
              aria-current={name === pageName ? 'page' : undefined}>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
    <Ornament slot="head" title={siteTitle} />
  </header>
);
