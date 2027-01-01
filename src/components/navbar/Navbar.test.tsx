/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing';

import {
  Provider as EditModeProvider,
  useState as useEditModeState,
} from '../../contexts/EditModeState';
import { SkinProvider } from '../../contexts/Skin';
import { ThemeModeProvider } from '../../contexts/ThemeMode';
import { FetchViewerDocument } from '../../graphql/generated/ops';
import { Navbar } from '.';

jest.mock('../../generated/skins.json', () => ({
  defaultSkin: 'house',
  skins: [
    { id: 'house', modes: ['light', 'dark'] },
    { id: 'test-dark', modes: ['dark'] },
    {
      id: 'test-looks',
      modes: ['light', 'dark'],
      looks: ['green', 'amber'],
    },
  ],
}));

const Probe: React.FC = () => {
  const [{ showModal }] = useEditModeState();
  return <output>{showModal ? 'open' : 'closed'}</output>;
};

const renderNavbar = (viewer: { id: string; username: string } | null) =>
  render(
    <MockedProvider
      mocks={[
        {
          request: { query: FetchViewerDocument },
          result: {
            data: { viewer: viewer && { __typename: 'Viewer', ...viewer } },
          },
        },
      ]}>
      <SkinProvider>
        <ThemeModeProvider>
          <EditModeProvider>
            <Navbar pageName="posts" />
            <Probe />
          </EditModeProvider>
        </ThemeModeProvider>
      </SkinProvider>
    </MockedProvider>
  );

// jsdom does not turn a key press on a button into a click, so this does what
// a browser does: Enter clicks on keydown and Space clicks on keyup, unless a
// handler prevents the default.
const press = (element: HTMLElement, key: 'Enter' | ' ') => {
  const down = fireEvent.keyDown(element, { key });
  if (down && key === 'Enter') fireEvent.click(element);
  const up = fireEvent.keyUp(element, { key });
  if (down && up && key === ' ') fireEvent.click(element);
};

const answerViewer = () =>
  act(() => new Promise(resolve => setTimeout(resolve, 0)));

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.dataset.skin = 'house';
  document.documentElement.dataset.mode = 'light';
  document.documentElement.dataset.look = 'default';
});

it('shows logout to a logged-in account without ?edit', async () => {
  renderNavbar({ id: '1', username: 'owner' });

  expect(await screen.findByLabelText('log out owner')).toBeTruthy();
});

it('shows no logout to a visitor', async () => {
  renderNavbar(null);

  // Let the viewer query answer before checking.
  await answerViewer();
  expect(screen.queryByText('logout')).toBeNull();
  expect(screen.getByText('dean slama')).toBeTruthy();
});

it.each([
  ['a click', (title: HTMLElement) => fireEvent.click(title)],
  ['Enter', (title: HTMLElement) => press(title, 'Enter')],
  ['Space', (title: HTMLElement) => press(title, ' ')],
])('toggles edit mode with %s on the title', async (_name, activate) => {
  const { container } = renderNavbar(null);
  await answerViewer();
  const title = screen.getByRole('button', { name: 'dean slama' });
  const state = container.querySelector('output');

  expect(title.tagName).toBe('BUTTON');
  activate(title);
  expect(state?.textContent).toBe('open');
  activate(title);
  expect(state?.textContent).toBe('closed');
});

it('marks only the link of the current page', async () => {
  const { container } = renderNavbar(null);
  await answerViewer();

  const current = container.querySelectorAll('[aria-current]');
  expect(current).toHaveLength(1);
  expect(current[0].getAttribute('aria-current')).toBe('page');
  expect(current[0].getAttribute('href')).toBe('/posts');
});

it('shows the mode that the toggle switches to', async () => {
  renderNavbar(null);
  await answerViewer();
  const toggle = screen.getByRole('button', { name: 'switch to dark mode' });
  expect(toggle.dataset.target).toBe('dark');

  fireEvent.click(toggle);

  expect(toggle.dataset.target).toBe('light');
  expect(toggle.getAttribute('aria-label')).toBe('switch to light mode');
  expect(document.documentElement.dataset.mode).toBe('dark');
});

it('names the look that the toggle switches to, whatever the mode is', async () => {
  document.documentElement.dataset.skin = 'test-looks';
  document.documentElement.dataset.mode = 'dark';
  const { container } = renderNavbar(null);
  await answerViewer();
  const toggle = screen.getByRole('button', { name: 'switch to amber' });
  const label = container.querySelector('.mode-toggle-label');
  expect(label?.textContent).toBe('amber');

  fireEvent.click(toggle);

  expect(toggle.getAttribute('aria-label')).toBe('switch to green');
  expect(label?.textContent).toBe('green');
  expect(document.documentElement.dataset.look).toBe('alternate');
});

it('shows no mode toggle for a skin with one mode', async () => {
  document.documentElement.dataset.skin = 'test-dark';
  document.documentElement.dataset.mode = 'dark';
  const { container } = renderNavbar(null);
  await answerViewer();

  expect(container.querySelector('.mode-toggle')).toBeNull();
  expect(document.documentElement.dataset.mode).toBe('dark');
});
