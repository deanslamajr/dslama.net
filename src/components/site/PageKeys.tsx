import React, { useEffect } from 'react';
import Router from 'next/router';

import { useState as useEditModeState } from '../../contexts/EditModeState';
import { NAV_PAGES } from './navPages';
import { arePageKeysOn } from './pageKeysPreference';
import { isPickerOn } from './SkinPicker';
import { PageName } from './types';

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches('input, textarea, select'));

const isPanelOpen = () => {
  try {
    return Boolean(document.querySelector('.skin-picker-panel:popover-open'));
  } catch (error) {
    // A browser without popovers does not know the selector.
    return false;
  }
};

const isPlainKey = (event: KeyboardEvent) =>
  !event.defaultPrevented &&
  !event.repeat &&
  !event.isComposing &&
  !event.ctrlKey &&
  !event.altKey &&
  !event.metaKey &&
  !event.shiftKey;

// The keys 1 to 4 open the four pages, in the order of the nav:
// skins/CONTRACT.md, section 5.5. The switch that turns them off is in the
// panel of the skin picker, so without the picker there are no keys.
export const PageKeys: React.FC<{ pageName: PageName }> = ({ pageName }) => {
  const [{ showModal: isEditorOpen }] = useEditModeState();

  useEffect(() => {
    if (isEditorOpen || !isPickerOn()) return;

    const openPage = (event: KeyboardEvent) => {
      const page = NAV_PAGES.find((_, index) => event.key === `${index + 1}`);
      if (!page || page.name === pageName) return;
      if (!isPlainKey(event) || isTextField(event.target)) return;
      if (isPanelOpen() || !arePageKeysOn()) return;
      event.preventDefault();
      Router.push(page.href);
    };
    document.addEventListener('keydown', openPage);
    return () => document.removeEventListener('keydown', openPage);
  }, [isEditorOpen, pageName]);

  return null;
};
