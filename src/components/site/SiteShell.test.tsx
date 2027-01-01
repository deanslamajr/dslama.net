/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render } from '@testing-library/react';

import { SiteShell } from './SiteShell';

jest.mock('../navbar', () => ({ Navbar: () => null }));
jest.mock('./PageKeys', () => ({ PageKeys: () => null }));
jest.mock('./SkinPicker', () => ({ SkinPicker: () => null }));

// The build date is read when the module loads.
const renderShell = (buildDate?: string) => {
  let Shell = SiteShell;
  if (buildDate) process.env.NEXT_PUBLIC_BUILD_DATE = buildDate;
  jest.isolateModules(() => {
    Shell = jest.requireActual('./SiteShell').SiteShell;
  });
  delete process.env.NEXT_PUBLIC_BUILD_DATE;
  return render(<Shell pageName="posts" isChangingRoute={false} />).container
    .firstElementChild as HTMLElement;
};

it('carries the build date as an edition', () => {
  const site = renderShell('2027-01-01');
  expect(site.dataset.buildDate).toBe('2027-01-01');
  expect(site.getAttribute('style')).toBe(
    '--build-date: "Friday, 1 January 2027"; --build-volume: "XXVII"; --build-number: "1";'
  );
});

it('has no edition without a build date', () => {
  const site = renderShell();
  expect(site.dataset.page).toBe('posts');
  expect(site.hasAttribute('data-build-date')).toBe(false);
  expect(site.hasAttribute('style')).toBe(false);
});
