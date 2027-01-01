import React, { useEffect, useRef } from 'react';

import { Skin, useSkin } from '../../contexts/Skin';
import { cssVars } from './cssVars';
import { PageKeysSwitch } from './PageKeysSwitch';
import { groupSkins, randomSkin, stepSkin } from './skinList';

// The build puts the value in the code. This is the only place that reads it.
export const isPickerOn = () => process.env.NEXT_PUBLIC_SKIN_PICKER === '1';

const PANEL_ID = 'skin-picker-panel';

// A click that the browser must handle: a new tab or a new window.
const opensElsewhere = (event: React.MouseEvent) =>
  event.button !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.shiftKey ||
  event.altKey;

type StepButtonProps = {
  kind: 'previous' | 'next' | 'random';
  sign: string;
  onClick: () => void;
};

// It needs the app. Before the app runs, a click does nothing.
const StepButton: React.FC<StepButtonProps> = ({ kind, sign, onClick }) => (
  <button
    type="button"
    className={`skin-picker-step skin-picker-step--${kind}`}
    aria-label={`${kind} skin`}
    onClick={onClick}>
    <span className="skin-picker-step-icon" aria-hidden="true">
      {sign}
    </span>
  </button>
);

type SkinLinkProps = {
  skin: Skin;
  isActive: boolean;
  onChoose: (id: string) => void;
};

const SkinLink: React.FC<SkinLinkProps> = ({ skin, isActive, onChoose }) => (
  // A query alone keeps the path. Before the app runs, the link loads the page
  // and the boot script reads the parameter.
  <a
    className="skin-picker-link"
    href={`?skin=${skin.id}`}
    data-kind="skin"
    data-skin-id={skin.id}
    aria-current={isActive ? 'true' : undefined}
    onClick={event => {
      if (opensElsewhere(event)) return;
      event.preventDefault();
      onChoose(skin.id);
    }}>
    <span className="skin-picker-name">{skin.name}</span>{' '}
    <span className="skin-picker-year">{skin.year}</span>
  </a>
);

// The picker slot of the footer: skins/CONTRACT.md, section 2. The panel is a
// native popover, so the button, Escape and a click outside work before the app
// runs. While the panel is open, it is in the top layer, above every bar.
export const SkinPicker: React.FC = () => {
  const { skin: active, skins, setSkin } = useSkin();
  const panel = useRef<HTMLDivElement>(null);

  // The skin changes when its stylesheet is ready. Two quick clicks on "next"
  // still go two skins ahead.
  const latestId = useRef(active.id);
  useEffect(() => {
    latestId.current = active.id;
  }, [active.id]);

  const choose = (id: string) => {
    latestId.current = id;
    setSkin(id);
  };

  // Also puts the focus back on the button, if it is in the panel. A browser
  // without popovers shows the panel all the time and has no such method.
  const closePanel = () => panel.current?.hidePopover?.();

  if (!isPickerOn()) return <nav className="skin-picker" aria-label="skins" />;

  const canStep = skins.length > 1;

  return (
    <nav
      className="skin-picker"
      aria-label="skins"
      onBlur={event => {
        // An open panel could hide the element that takes the focus next.
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) closePanel();
      }}>
      {canStep && (
        <StepButton
          kind="previous"
          sign="←"
          onClick={() => choose(stepSkin(skins, latestId.current, -1).id)}
        />
      )}
      <button
        type="button"
        className="skin-picker-button"
        popoverTarget={PANEL_ID}>
        <span className="skin-picker-label">skin</span>{' '}
        <span className="skin-picker-current">{active.name}</span>
      </button>
      {canStep && (
        <>
          <StepButton
            kind="next"
            sign="→"
            onClick={() => choose(stepSkin(skins, latestId.current, 1).id)}
          />
          <StepButton
            kind="random"
            sign="⇄"
            onClick={() => choose(randomSkin(skins, active.id).id)}
          />
        </>
      )}
      <div
        ref={panel}
        className="skin-picker-panel"
        id={PANEL_ID}
        popover="auto">
        {/* A filter field for a longer list goes here, above the groups. */}
        <div className="skin-picker-groups">
          {groupSkins(skins).map(({ era, skins: members }, groupIndex) => {
            const eraId = `skin-picker-era-${groupIndex}`;
            return (
              <div
                key={era}
                className="skin-picker-group"
                data-era={era ?? undefined}>
                {era !== null && (
                  <p className="skin-picker-era" id={eraId}>
                    {era}
                  </p>
                )}
                <ul
                  className="skin-picker-list"
                  data-count={members.length}
                  aria-labelledby={era === null ? undefined : eraId}
                  style={cssVars({ '--n': members.length })}>
                  {members.map((skin, index) => (
                    <li
                      key={skin.id}
                      className="skin-picker-item"
                      data-era={skin.era}
                      data-year={skin.year}
                      style={cssVars({ '--i': index })}>
                      <SkinLink
                        skin={skin}
                        isActive={skin.id === active.id}
                        onChoose={id => {
                          choose(id);
                          closePanel();
                        }}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <PageKeysSwitch />
      </div>
    </nav>
  );
};
