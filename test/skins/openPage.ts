import path from 'path';
import { Page, test } from '@playwright/test';

import { Mode, Skin } from './loadSkins';

const NOW = new Date('2026-01-01T12:00:00Z');
const REMOTE_IMAGE = path.join(__dirname, 'remote-image.png');

// The about picture and Markdown images come from other hosts. A local file
// replaces them, so that a run needs no network and always looks the same.
const stubRemoteRequests = (page: Page, origin: string) =>
  page.route(
    url => url.protocol.startsWith('http') && url.origin !== origin,
    route =>
      route.request().resourceType() === 'image'
        ? route.fulfill({ path: REMOTE_IMAGE })
        : route.abort()
  );

export const waitForFontsAndImages = async (page: Page): Promise<void> => {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(async () => {
    await document.fonts.ready;
    return Array.from(document.images).every(image => image.complete);
  });
};

// Opens a page of the site in one skin and mode.
export const openPage = async (
  page: Page,
  options: {
    baseURL: string | undefined;
    skin: Skin;
    mode: Mode;
    pagePath: string;
    width: number;
    height: number;
  }
): Promise<void> => {
  const { baseURL, skin, mode, pagePath, width, height } = options;
  await page.setViewportSize({ width, height });
  await page.clock.setFixedTime(NOW);
  await stubRemoteRequests(page, new URL(baseURL as string).origin);
  await page.addInitScript(
    ([themeMode, param]) => {
      window.localStorage.setItem('themeMode', themeMode as string);
      if (param) window.localStorage.setItem('skin', param);
    },
    [mode, skin.param]
  );
  await page.goto(skin.param ? `${pagePath}?skin=${skin.param}` : pagePath);
  await waitForFontsAndImages(page);
};

// The reporter prints each problem. Only a strict one fails the test.
export const record = (problems: string[], isStrict: boolean): string[] => {
  problems.forEach(description =>
    test.info().annotations.push({
      type: isStrict ? 'fail' : 'report',
      description,
    })
  );
  return isStrict ? problems : [];
};
