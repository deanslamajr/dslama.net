import React from 'react';

import { useSkin } from '../../contexts/Skin';
import { cssVars } from './cssVars';
import { houseFirst } from './skinList';

// The build puts the value in the code. This is the only place that reads it.
const isPickerOn = () => process.env.NEXT_PUBLIC_SKIN_PICKER === '1';

// A click that the browser must handle: a new tab or a new window.
const opensElsewhere = (event: React.MouseEvent) =>
  event.button !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.shiftKey ||
  event.altKey;

// The picker slot of the footer: skins/CONTRACT.md, section 2.
export const SkinPicker: React.FC = () => {
  const { skin: active, skins, setSkin } = useSkin();

  return (
    <nav className="skin-picker" aria-label="skins">
      {isPickerOn() && (
        <ul
          className="skin-picker-list"
          data-count={skins.length}
          style={cssVars({ '--n': skins.length })}>
          {houseFirst(skins).map((skin, index) => (
            <li
              key={skin.id}
              className="skin-picker-item"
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
                }}>
                {skin.name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
};
