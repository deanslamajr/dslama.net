import path from 'path';
import { expect, Page, test } from '@playwright/test';

import { findAxeProblems } from './axe';
import { loadSkins } from './loadSkins';
import { openPage, record, waitForFontsAndImages } from './openPage';

const PAGES = [
  { name: 'about', path: '/' },
  { name: 'posts', path: '/posts' },
  { name: 'projects', path: '/projects' },
  { name: 'readings', path: '/readings' },
  { name: '404', path: '/this-page-does-not-exist' },
];
const VIEWPORTS = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
];
const AXE_WIDTH = 1280;
// Longer pages are cut here, because the references are stored in git. Axe
// still checks the whole page.
const MAX_SCREENSHOT_HEIGHT = 3000;

// A full-page screenshot holds only what the document scrolls. The site can
// scroll inside an element that fills the window instead (Grommet's Main does),
// so make the window as high as that element's content.
const growToContent = async (page: Page, width: number, height: number) => {
  const hidden = await page.evaluate(() =>
    Array.from(document.querySelectorAll('body *'))
      .filter(
        element =>
          /auto|scroll/.test(getComputedStyle(element).overflowY) &&
          element.clientHeight > window.innerHeight / 2
      )
      .reduce(
        (most, { scrollHeight, clientHeight }) =>
          Math.max(most, scrollHeight - clientHeight),
        0
      )
  );
  if (hidden > 0) {
    await page.setViewportSize({ width, height: height + hidden });
    await waitForFontsAndImages(page);
  }
};

// If the loader falls back to another skin or mode, the screenshots are wrong
// even when they are stable.
const findSkinProblems = async (page: Page, skin: string, mode: string) => {
  const active = await page.evaluate(() => ({
    ...document.documentElement.dataset,
  }));
  return active.skin === skin && active.mode === mode
    ? []
    : [
        `skin: data-skin is ${active.skin} and data-mode is ${active.mode}, expected ${skin} and ${mode}`,
      ];
};

const findScreenshotProblem = async (
  page: Page,
  width: number,
  name: string[]
) => {
  const pageHeight = await page.evaluate(
    () => document.documentElement.scrollHeight
  );
  const height = Math.min(pageHeight, MAX_SCREENSHOT_HEIGHT);
  try {
    await expect(page).toHaveScreenshot(name, {
      fullPage: true,
      clip: { x: 0, y: 0, width, height },
    });
    return [];
  } catch (error) {
    // eslint-disable-next-line no-control-regex
    const text = String((error as Error).message).replace(/\x1b\[\d+m/g, '');
    const reason = text
      .split('\n')
      .find(line => /pixels|Expected an image|doesn't exist/.test(line));
    return [`screenshot: ${(reason || text).trim()}`];
  }
};

for (const skin of loadSkins(process.env.SKIN_ID)) {
  for (const mode of skin.modes) {
    for (const { name, path: pagePath } of PAGES) {
      for (const { width, height } of VIEWPORTS) {
        test(`${skin.id} ${mode} ${name}-${width}`, async ({
          page,
          baseURL,
        }) => {
          await openPage(page, {
            baseURL,
            skin,
            mode,
            pagePath,
            width,
            height,
          });
          await growToContent(page, width, height);

          const skinProblems = skin.param
            ? await findSkinProblems(page, skin.id, mode)
            : [];
          const screenshotProblems = await findScreenshotProblem(page, width, [
            skin.id,
            mode,
            `${name}-${width}.png`,
          ]);
          const axeProblems =
            width === AXE_WIDTH
              ? await findAxeProblems(
                  page,
                  path.join(
                    __dirname,
                    `results/axe/${skin.id}/${mode}/${name}.json`
                  )
                )
              : [];

          const failures = [
            ...record(skinProblems, skin.isStrict),
            ...record(screenshotProblems, skin.isStrict),
            ...record(axeProblems, skin.isAxeStrict),
          ];
          expect(failures).toEqual([]);
        });
      }
    }
  }
}
