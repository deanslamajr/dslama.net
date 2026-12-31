import React from 'react';

import { siteTitle } from '../../constants';
import { Navbar } from '../navbar';
import { Ornament } from './Ornament';
import { PageName } from './types';

type SiteShellProps = {
  pageName: PageName;
  isChangingRoute: boolean;
  children?: React.ReactNode;
};

// Everything that a skin styles: skins/CONTRACT.md, section 2.
export const SiteShell: React.FC<SiteShellProps> = ({
  pageName,
  isChangingRoute,
  children,
}) => (
  <div className="site" data-page={pageName} data-title={siteTitle}>
    <a className="skip-link" href="#main">
      Skip to content
    </a>
    <Ornament slot="site-top" title={siteTitle} />
    <Navbar pageName={pageName} />
    {children}
    <footer className="site-foot">
      <Ornament slot="foot" title={siteTitle} />
      {/* The picker slot. It is empty while the picker is off. */}
      <nav className="skin-picker" aria-label="skins" />
    </footer>
    {isChangingRoute && (
      <div className="site-busy" role="status">
        <span className="visually-hidden">Loading page</span>
        <Ornament slot="busy" />
      </div>
    )}
    <Ornament slot="site-bottom" title={siteTitle} />
  </div>
);
