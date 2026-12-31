import { spawnSync } from 'child_process';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { checkSkins } = require('../scripts/check-skin-scope');

const FIXTURES = path.join(__dirname, '..', 'test', 'fixtures', 'skin-scope');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'check-skin-scope.js');
const AT = 'skins/demo/skin.css';

const problems = (name: string): string[] =>
  checkSkins(path.join(FIXTURES, name)).problems;

test('accepts a good stylesheet', () => {
  expect(checkSkins(path.join(FIXTURES, 'good'))).toEqual({
    count: 1,
    problems: [],
  });
});

test.each([
  ['prefix', [[1, 'does not start with']]],
  ['prefix-in-at-rule', [[3, 'does not start with']]],
  ['grommet', [1, 2, 3, 4].map(line => [line, 'styled-components class'])],
  [
    'portal',
    [
      [1, 'modal or portal'],
      [1, 'inside it'],
      [2, 'child combinator between body and .site'],
      [3, '#__next'],
      [3, 'inside it'],
      [4, 'sibling of the site root'],
      [5, 'inside it'],
    ],
  ],
  [
    'hidden-control',
    [
      [1, '.site-title'],
      [2, '.site-nav'],
      [3, '.site-nav-link'],
      [4, '.skip-link'],
      [5, '.mode-toggle'],
      [6, '!important'],
      [6, '.site-logout'],
      [7, '.page-title'],
      [8, '.item-meta'],
    ],
  ],
  ['import', [[1, '@import is not allowed']]],
  ['url', [1, 2, 3, 4, 5, 6].map(line => [line, 'outside the skin'])],
  ['keyframes-name', [[1, '@keyframes name must start with demo-']]],
  ['font-family', [[2, '@font-face family must start with demo-']]],
  [
    'contract',
    [
      [2, 'color is not allowed on html or body'],
      [3, '!important'],
      [4, 'universal selector'],
      [5, 'div element'],
    ],
  ],
] as [string, [number, string][]][])('rejects %s', (name, expected) => {
  const found = problems(name);
  expected.forEach(([line, text]) => {
    expect(
      found.filter(p => p.startsWith(`${AT}:${line}: `) && p.includes(text))
    ).not.toHaveLength(0);
  });
  expect(found).toHaveLength(expected.length);
});

test('the script exits 1 with one line per problem', () => {
  const run = spawnSync(
    process.execPath,
    [SCRIPT, path.join(FIXTURES, 'url')],
    { encoding: 'utf8' }
  );
  expect(run.status).toBe(1);
  expect(run.stderr.trim().split('\n')).toHaveLength(6);
});

test('the script exits 0 when there is no skin folder', () => {
  const run = spawnSync(process.execPath, [SCRIPT, FIXTURES], {
    encoding: 'utf8',
  });
  expect(run.status).toBe(0);
  expect(run.stdout).toBe('0 skin stylesheets, all in scope\n');
});
