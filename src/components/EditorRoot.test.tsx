/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';

import { SkinProvider } from '../contexts/Skin';
import { ThemeModeProvider } from '../contexts/ThemeMode';
import { EditorPortal } from './EditorRoot';

const App: React.FC<{ isOpen: boolean }> = ({ isOpen }) => (
  <SkinProvider>
    <ThemeModeProvider>
      <div className="site">
        {isOpen && (
          <EditorPortal>
            <p>editor</p>
          </EditorPortal>
        )}
      </div>
    </ThemeModeProvider>
  </SkinProvider>
);

it('renders outside the site and makes the site inert while it is open', () => {
  const { container, rerender } = render(<App isOpen />);
  const site = container.querySelector('.site') as HTMLElement;

  expect(site.contains(screen.getByText('editor'))).toBe(false);
  expect(site.hasAttribute('inert')).toBe(true);

  rerender(<App isOpen={false} />);
  expect(site.hasAttribute('inert')).toBe(false);
});
