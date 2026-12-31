import React, { useRef } from 'react';

import { useSkin } from '../../contexts/Skin';
import { cssVars } from './cssVars';
import { houseFirst } from './skinList';

// The build puts the value in the code. This is the only place that reads it.
const isPickerOn = () => process.env.NEXT_PUBLIC_SKIN_PICKER === '1';

const PANEL_ID = 'skin-picker-panel';

// A click that the browser must handle: a new tab or a new window.
const opensElsewhere = (event: React.MouseEvent) =>
  event.button !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.shiftKey ||
  event.altKey;

// The picker slot of the footer: skins/CONTRACT.md, section 2. The panel is a
// native popover, so the button, Escape and a click outside work before the app
// runs. While the panel is open, it is in the top layer, above every bar.
export const SkinPicker: React.FC = () => {
  const { skin: active, skins, setSkin } = useSkin();
  const panel = useRef<HTMLDivElement>(null);

  // Also puts the focus back on the button, if it is in the panel. A browser
  // without popovers shows the panel all the time and has no such method.
  const closePanel = () => panel.current?.hidePopover?.();

  if (!isPickerOn()) return <nav className="skin-picker" aria-label="skins" />;

  return (
    <nav
      className="skin-picker"
      aria-label="skins"
      onBlur={event => {
        // An open panel could hide the element that takes the focus next.
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) closePanel();
      }}>
      <button
        type="button"
        className="skin-picker-button"
        popoverTarget={PANEL_ID}>
        <span className="skin-picker-label">skin</span>{' '}
        <span className="skin-picker-current">{active.name}</span>
      </button>
      <div
        ref={panel}
        className="skin-picker-panel"
        id={PANEL_ID}
        popover="auto">
        <ul
          className="skin-picker-list"
          data-count={skins.length}
          style={cssVars({ '--n': skins.length })}>
          {houseFirst(skins).map((skin, index) => (
            <li
              key={skin.id}
              className="skin-picker-item"
              data-era={skin.era}
              data-year={skin.year}
              style={cssVars({ '--i': index })}>
              {/* A query alone keeps the path. Before the app runs, the link
                  loads the page and the boot script reads the parameter. */}
              <a
                className="skin-picker-link"
                href={`?skin=${skin.id}`}
                data-kind="skin"
                data-skin-id={skin.id}
                aria-current={skin.id === active.id ? 'true' : undefined}
                onClick={event => {
                  if (opensElsewhere(event)) return;
                  event.preventDefault();
                  setSkin(skin.id);
                  closePanel();
                }}>
                {skin.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};
