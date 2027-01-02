import React from 'react';

import { siteTitle } from '../../constants';
import { buildEdition } from '../../edition';
import { Navbar } from '../navbar';
import { cssVars } from './cssVars';
import { Ornament } from './Ornament';
import { PageKeys } from './PageKeys';
import { SkinPicker } from './SkinPicker';
import { PageName } from './types';

type SiteShellProps = {
  pageName: PageName;
  isChangingRoute: boolean;
  children?: React.ReactNode;
};

// As CSS strings, so that a skin can print them with content.
const editionVars =
  buildEdition &&
  cssVars({
    '--build-date': `"${buildEdition.longDate}"`,
    '--build-volume': `"${buildEdition.volume}"`,
    '--build-number': `"${buildEdition.number}"`,
  });

// Everything that a skin styles: skins/CONTRACT.md, section 2.
export const SiteShell: React.FC<SiteShellProps> = ({
  pageName,
  isChangingRoute,
  children,
}) => (
  <div
    className="site"
    data-page={pageName}
    data-title={siteTitle}
    data-build-date={buildEdition?.date}
    style={editionVars}>
    <PageKeys pageName={pageName} />
    <a className="skip-link" href="#main">
      Skip to content
    </a>
    <Ornament slot="site-top" title={siteTitle} />
    <Navbar pageName={pageName} />
    {children}
    <footer className="site-foot">
      <Ornament slot="foot" title={siteTitle} />
      <SkinPicker />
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
