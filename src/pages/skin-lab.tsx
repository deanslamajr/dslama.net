import React, { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import { GetStaticProps } from 'next';
import styled from 'styled-components';

import { orderSkins } from '../components/site/skinList';
import {
  readShownMode,
  storeLook,
  storeMode,
  systemMode,
  ThemeMode,
} from '../contexts/modePreference';
import { useSkin } from '../contexts/Skin';

// The skin lab: the pages of one skin side by side, for design work. It exists
// in development only. It renders outside .site, so no skin styles it.

const ROUTES = [
  { name: 'about', path: '/' },
  { name: 'posts', path: '/posts' },
  { name: 'projects', path: '/projects' },
  { name: 'readings', path: '/readings' },
  { name: '404', path: '/404' },
];

const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

// Its own colors and font, because a skin can set a background on <html>.
const Lab = styled.div`
  box-sizing: border-box;
  min-height: 100vh;
  padding: 16px;
  background: #eee;
  color: #111;
  font:
    14px/1.4 system-ui,
    sans-serif;
`;

const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
`;

const Row = styled.section`
  display: flex;
  gap: 16px;
  align-items: flex-start;
`;

const Wide = styled.div`
  flex: 1;
  min-width: 0;
  overflow: hidden;
`;

const Narrow = styled.div`
  flex: none;
`;

const Frame = styled.iframe`
  display: block;
  border: 0;
  background: #fff;
  transform-origin: top left;
`;

type FrameProps = { src: string; title: string };

// A 1280 px page, scaled down to the width of its column.
const DesktopFrame: React.FC<FrameProps> = ({ src, title }) => {
  const column = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const measure = () => {
      const width = column.current?.clientWidth;
      if (width) setScale(Math.min(1, width / DESKTOP.width));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  return (
    <Wide ref={column} style={{ height: DESKTOP.height * scale }}>
      <Frame
        src={src}
        title={title}
        {...DESKTOP}
        style={{ transform: `scale(${scale})` }}
      />
    </Wide>
  );
};

const SkinLab = (): React.JSX.Element => {
  const { skins } = useSkin();
  const [skinId, setSkinId] = useState<string | null>(null);
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('skin');
    const known = skins.some(skin => skin.id === requested);
    setSkinId(known ? requested : 'house');
    setMode(readShownMode() || 'light');
  }, [skins]);

  const skin = skins.find(({ id }) => id === skinId);
  const shownMode = skin?.modes.includes(mode) ? mode : skin?.modes[0];

  const chooseSkin = (id: string) => {
    window.history.replaceState(window.history.state, '', `?skin=${id}`);
    setSkinId(id);
  };

  // The frames read the stored mode when they load, so a change loads them again.
  const chooseMode = (next: ThemeMode) => {
    storeMode(next);
    storeLook(next === systemMode() ? 'default' : 'alternate');
    setMode(next);
  };

  return (
    <Lab>
      <Head>
        <title>skin lab</title>
        <meta name="robots" content="noindex" />
      </Head>
      {skin && (
        <>
          <Controls>
            <label>
              skin{' '}
              <select
                value={skin.id}
                onChange={event => chooseSkin(event.target.value)}>
                {orderSkins(skins).map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {skin.modes.length > 1 &&
              skin.modes.map(option => (
                <label key={option}>
                  <input
                    type="radio"
                    name="mode"
                    checked={shownMode === option}
                    onChange={() => chooseMode(option)}
                  />{' '}
                  {option}
                </label>
              ))}
          </Controls>
          {ROUTES.map(({ name, path }) => {
            const key = `${skin.id}-${shownMode}-${name}`;
            const src = `${path}?skin=${skin.id}`;
            return (
              <React.Fragment key={name}>
                <h2>{name}</h2>
                <Row>
                  <DesktopFrame
                    key={`${key}-desktop`}
                    src={src}
                    title={`${name} desktop`}
                  />
                  <Narrow>
                    <Frame
                      key={`${key}-phone`}
                      src={src}
                      title={`${name} phone`}
                      {...PHONE}
                    />
                  </Narrow>
                </Row>
              </React.Fragment>
            );
          })}
        </>
      )}
    </Lab>
  );
};

export const getStaticProps: GetStaticProps = async () =>
  process.env.NODE_ENV === 'production' ? { notFound: true } : { props: {} };

export default SkinLab;
