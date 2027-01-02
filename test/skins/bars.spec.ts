import path from 'path';
import { expect, Page, test } from '@playwright/test';

import { findAxeProblems } from './axe';
import { loadSkins } from './loadSkins';
import { openPage, record } from './openPage';

// The header and the footer stay on screen, and the skin picker opens above the
// footer: skins/CONTRACT.md, sections 2.1 and 2.2. The readings page is the
// longest one.
const PAGE_PATH = '/readings';
const VIEWPORTS = [
  { width: 390, height: 844, textSize: 100 },
  { width: 1280, height: 800, textSize: 100 },
  { width: 320, height: 640, textSize: 100 },
  { width: 390, height: 844, textSize: 200 },
];
// The part of a 390 by 844 screen that the bars may cover, and the target.
const COVER_LIMIT = 1 / 3;
const COVER_TARGET = 1 / 4;
const TABS = 30;
const ACTION_TIMEOUT_MS = 5000;
const RESULTS = path.join(__dirname, 'results/bars');

const CONTROLS =
  '.site-nav-link, .mode-toggle, .skin-picker-button, .skin-picker-step';

const scrollTo = async (page: Page, part: number) => {
  await page.evaluate(share => {
    const { scrollHeight, clientHeight } = document.documentElement;
    window.scrollTo({
      top: (scrollHeight - clientHeight) * share,
      behavior: 'instant',
    });
  }, part);
  // The browser moves a sticky element in the next frame.
  await page.evaluate(
    () =>
      new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      )
  );
};

// The visible controls that are not completely on screen, or that another
// element covers.
const findUnreachable = async (page: Page, selector: string) => {
  const found = await page.evaluate(query => {
    const { clientWidth, clientHeight } = document.documentElement;
    return Array.from(document.querySelectorAll(query))
      .filter(element => element.getClientRects().length > 0)
      .map(element => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        const isOffScreen =
          left < -1 ||
          top < -1 ||
          right > clientWidth + 1 ||
          bottom > clientHeight + 1;
        const middle = (top + bottom) / 2;
        const isCovered = [left + 4, (left + right) / 2, right - 4].some(
          x => !element.contains(document.elementFromPoint(x, middle))
        );
        const page = element.getAttribute('data-page');
        return {
          name: `.${element.className}${page ? ` ${page}` : ''}`,
          isOffScreen,
          isCovered: isCovered && !isOffScreen,
        };
      });
  }, selector);
  const list = (label: string, items: typeof found) =>
    items.length
      ? [`${label}: ${items.map(({ name }) => name).join(', ')}`]
      : [];
  return [
    ...(found.length ? [] : [`not on the page: ${selector}`]),
    ...list(
      'off screen',
      found.filter(({ isOffScreen }) => isOffScreen)
    ),
    ...list(
      'covered',
      found.filter(({ isCovered }) => isCovered)
    ),
  ];
};

// The share of the screen height behind fixed and sticky elements. An overlay
// that lets clicks through, such as scan lines, hides nothing.
const measureCover = (page: Page) =>
  page.evaluate(() => {
    const height = document.documentElement.clientHeight;
    const rows = new Array(height).fill(false);
    Array.from(document.querySelectorAll('.site *'))
      .filter(element => {
        const { position, pointerEvents } = getComputedStyle(element);
        return /fixed|sticky/.test(position) && pointerEvents !== 'none';
      })
      .forEach(element => {
        const { top, bottom } = element.getBoundingClientRect();
        rows.fill(true, Math.max(0, Math.round(top)), Math.max(0, bottom));
      });
    return rows.filter(Boolean).length / height;
  });

// Whether the element that has the focus is off screen or under a bar.
const findHiddenFocus = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return [];
    const name = `${element.className || element.tagName} "${(element.textContent || '').trim().slice(0, 30)}"`;
    const { clientWidth, clientHeight } = document.documentElement;
    const hidden = Array.from(element.getClientRects()).find(rect => {
      const x = Math.min(rect.left + rect.width / 2, clientWidth - 1);
      return [rect.top + 2, rect.bottom - 2].some(y => {
        if (y < 0 || y > clientHeight) return true;
        const bar = document
          .elementFromPoint(x, y)
          ?.closest('.site-head, .site-foot');
        return Boolean(bar && !bar.contains(element));
      });
    });
    return hidden
      ? [
          `the focus is hidden on ${name}, from ${Math.round(hidden.top)} to ${Math.round(hidden.bottom)} of ${clientHeight}px`,
        ]
      : [];
  });

const pressTab = async (page: Page, key: 'Tab' | 'Shift+Tab') => {
  const problems: string[] = [];
  for (let count = 0; count < TABS; count += 1) {
    await page.keyboard.press(key);
    problems.push(...(await findHiddenFocus(page)));
  }
  return problems.length
    ? [`${key}: ${problems[0]} (${problems.length} of ${TABS})`]
    : [];
};

const PANEL = '.skin-picker-panel';

// A focus on a control in a bar must not move the page.
const findJumps = async (page: Page) => {
  const problems: string[] = [];
  for (const selector of ['.site-nav-link', '.skin-picker-button']) {
    const distance = await page
      .locator(selector)
      .first()
      .evaluate((element: HTMLElement) => {
        const before = window.scrollY;
        element.focus();
        return Math.round(window.scrollY - before);
      });
    if (distance) {
      problems.push(`the focus on ${selector} scrolls ${distance}px`);
    }
  }
  return problems;
};

const findOpenPanelProblems = async (page: Page) => {
  await page.locator('.skin-picker-button').press('Enter');
  const panel = page.locator(PANEL);
  if (!(await panel.isVisible())) return ['the panel does not open'];
  return findUnreachable(
    page,
    `${PANEL}, .skin-picker-group:first-child .skin-picker-link`
  );
};

// Escape, and the choice of a skin. Both put the focus back on the button.
const findClosingProblems = async (page: Page, skinId: string) => {
  const problems: string[] = [];
  const panel = page.locator(PANEL);
  const button = page.locator('.skin-picker-button');
  const hasFocus = () =>
    button.evaluate(element => element === document.activeElement);

  await page.keyboard.press('Escape');
  if (await panel.isVisible()) problems.push('Escape does not close the panel');
  if (!(await hasFocus())) problems.push('Escape does not focus the button');

  const other = skinId === 'house' ? 'terminal' : 'house';
  await button.focus();
  await page.keyboard.press('Enter');
  await page.locator(`${PANEL} [data-skin-id="${other}"]`).click();
  await waitForSkin(page, other);
  if (await panel.isVisible()) problems.push('a choice leaves the panel open');
  if (!(await hasFocus())) problems.push('a choice does not focus the button');
  return problems;
};

const waitForSkin = (page: Page, id: string) =>
  page.waitForFunction(
    skinId => document.documentElement.dataset.skin === skinId,
    id
  );

// The item in the middle of the screen.
const findMiddleItem = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('.item')).findIndex(
      item => item.getBoundingClientRect().bottom > window.innerHeight / 2
    )
  );

// One tap on each step button. The order comes from the panel. The other skins
// decide where the item lands, so one item of difference is fine.
const findStepProblems = async (page: Page, skinId: string) => {
  const problems: string[] = [];
  const order = await page
    .locator('.skin-picker-link')
    .evaluateAll(links =>
      links.map(link => (link as HTMLElement).dataset.skinId as string)
    );
  const tap = async (kind: string) => {
    await page.locator(`.skin-picker-step--${kind}`).click();
    if (await page.locator(PANEL).isVisible()) {
      problems.push(`${kind} opens the panel`);
    }
  };
  const item = await findMiddleItem(page);
  await tap('next');
  await waitForSkin(page, order[(order.indexOf(skinId) + 1) % order.length]);
  const moved = Math.abs((await findMiddleItem(page)) - item);
  if (moved > 1) problems.push(`next moves the page by ${moved} items`);
  await tap('previous');
  await waitForSkin(page, skinId);
  await tap('random');
  await page.waitForFunction(
    id => document.documentElement.dataset.skin !== id,
    skinId
  );
  return problems;
};

// A tap cannot reach a control that is off screen. A draft skin reports that
// and does not fail.
const orStopped = (check: Promise<string[]>) =>
  check.catch((error: Error) => [
    `cannot use it: ${error.message.split('\n')[0]}`,
  ]);

for (const skin of loadSkins(process.env.SKIN_ID)) {
  for (const mode of skin.modes) {
    for (const { width, height, textSize } of VIEWPORTS) {
      const size = `${width}${textSize === 100 ? '' : `-text-${textSize}`}`;
      const name = `${skin.id}-${mode}-${size}`;

      test(`bars ${skin.id} ${mode} ${size}`, async ({ page, baseURL }) => {
        page.setDefaultTimeout(ACTION_TIMEOUT_MS);
        const problems: string[] = [];
        const add = (where: string, found: string[]) =>
          problems.push(...found.map(problem => `${where}: ${problem}`));
        const screenshot = (state: string) =>
          page.screenshot({
            path: path.join(RESULTS, `${name}-${state}.png`),
            animations: 'disabled',
          });

        await openPage(page, {
          baseURL,
          skin,
          mode,
          pagePath: PAGE_PATH,
          width,
          height,
        });
        await page.evaluate(percent => {
          document.documentElement.style.fontSize = `${percent}%`;
        }, textSize);

        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        if (overflow > 0) {
          add('width', [`the page scrolls ${overflow}px to the side`]);
        }

        if (textSize === 100) {
          add('focus', await pressTab(page, 'Tab'));
          add('focus', await pressTab(page, 'Shift+Tab'));
        }

        await scrollTo(page, 1);
        await screenshot('end');
        add('end', await findUnreachable(page, CONTROLS));

        await scrollTo(page, 0.5);
        await screenshot('middle');
        const unreachable = await findUnreachable(page, CONTROLS);
        add('middle', unreachable);
        if (!unreachable.length) add('middle', await findJumps(page));

        if (width === 390 && textSize === 100) {
          const cover = await measureCover(page);
          const text = `the bars cover ${(cover * 100).toFixed(1)}% of the screen`;
          record([`bars: ${text}`], false);
          if (cover > COVER_LIMIT)
            add('middle', [`${text}, more than a third`]);
          else if (cover > COVER_TARGET) {
            record([`bars: over the target of a quarter`], false);
          }
        }

        const panelProblems = await findOpenPanelProblems(page);
        add('panel', panelProblems);
        await screenshot('open');
        if (!panelProblems.includes('the panel does not open')) {
          if (textSize === 100) {
            add(
              'panel',
              await findAxeProblems(page, `${RESULTS}/${name}.json`)
            );
          }
          add('panel', await orStopped(findClosingProblems(page, skin.id)));
        }

        if (width === 390 && textSize === 100) {
          await openPage(page, {
            baseURL,
            skin,
            mode,
            pagePath: PAGE_PATH,
            width,
            height,
          });
          await scrollTo(page, 0.5);
          add('steps', await orStopped(findStepProblems(page, skin.id)));
        }

        expect(record(problems, skin.isStrict)).toEqual([]);
      });
    }
  }
}
