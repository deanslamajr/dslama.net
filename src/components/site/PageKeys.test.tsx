/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Router from 'next/router';

import { useState as useEditModeState } from '../../contexts/EditModeState';
import { PageKeys } from './PageKeys';
import { PageKeysSwitch } from './PageKeysSwitch';
import { PageName } from './types';

jest.mock('next/router', () => ({
  __esModule: true,
  default: { push: jest.fn() },
}));
jest.mock('../../contexts/EditModeState', () => ({ useState: jest.fn() }));

const push = jest.mocked(Router.push);

const setEditorOpen = (showModal: boolean) =>
  jest
    .mocked(useEditModeState)
    .mockReturnValue([{ showModal }, jest.fn()] as unknown as ReturnType<
      typeof useEditModeState
    >);

const renderKeys = (pageName: PageName = 'posts') =>
  render(
    <>
      <PageKeys pageName={pageName} />
      <PageKeysSwitch />
      <input aria-label="text" />
      <textarea aria-label="long text" />
      <select aria-label="choice" />
    </>
  );

const press = (key: string, init = {}, target: Element = document.body) =>
  fireEvent.keyDown(target, { key, ...init });

beforeEach(() => {
  push.mockClear();
  window.localStorage.clear();
  process.env.NEXT_PUBLIC_SKIN_PICKER = '1';
  setEditorOpen(false);
});

afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.NEXT_PUBLIC_SKIN_PICKER;
});

it('opens the four pages with the keys 1 to 4', () => {
  renderKeys('not-found');
  ['1', '2', '3', '4', '0', '5', 'a'].forEach(key => press(key));
  expect(push.mock.calls).toEqual([
    ['/'],
    ['/posts'],
    ['/projects'],
    ['/readings'],
  ]);
});

it('does nothing for the page that is open', () => {
  renderKeys('posts');
  press('2');
  expect(push).not.toHaveBeenCalled();
});

it('leaves a key to a text field', () => {
  renderKeys();
  ['text', 'long text', 'choice'].forEach(name =>
    press('1', {}, screen.getByLabelText(name))
  );
  // jsdom does not know isContentEditable.
  const editable = screen.getByRole('button');
  Object.defineProperty(editable, 'isContentEditable', { value: true });
  press('1', {}, editable);
  expect(push).not.toHaveBeenCalled();
});

it('leaves a key with a modifier, and a held key, to the browser', () => {
  renderKeys();
  ['ctrlKey', 'altKey', 'metaKey', 'shiftKey', 'repeat'].forEach(name =>
    press('1', { [name]: true })
  );
  expect(push).not.toHaveBeenCalled();
});

it('does nothing while the editor or its login form is open', () => {
  setEditorOpen(true);
  renderKeys();
  press('1');
  expect(push).not.toHaveBeenCalled();
});

it('does nothing while the panel of the skin picker is open', () => {
  renderKeys();
  // jsdom has no popovers.
  const query = jest
    .spyOn(document, 'querySelector')
    .mockReturnValue(document.body);
  press('1');
  expect(query).toHaveBeenCalledWith('.skin-picker-panel:popover-open');
  expect(push).not.toHaveBeenCalled();
});

it('does nothing without the picker, which holds the switch', () => {
  delete process.env.NEXT_PUBLIC_SKIN_PICKER;
  renderKeys();
  press('1');
  expect(push).not.toHaveBeenCalled();
});

it('has a switch that turns the keys off, also after a reload', () => {
  const { unmount } = renderKeys();
  const name = (state: string) => ({
    name: `keys 1 to 4 open the pages: ${state}`,
  });
  fireEvent.click(screen.getByRole('button', name('on')));
  press('1');
  expect(push).not.toHaveBeenCalled();
  unmount();

  renderKeys();
  press('1');
  expect(push).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', name('off')));
  press('1');
  expect(push).toHaveBeenCalledWith('/');
});

it('lasts until a reload when there is no storage', () => {
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('no storage');
  });
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('no storage');
  });
  renderKeys();
  press('1');
  expect(push).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button'));
  press('1');
  expect(push).toHaveBeenCalledTimes(1);
});
