import fs from 'fs';
import path from 'path';

import { buildSkins, includesDrafts } from '../scripts/build-skins';
import { createSkinsDir } from '../test/skins';

let dir: ReturnType<typeof createSkinsDir>;

beforeEach(() => {
  dir = createSkinsDir();
});

afterEach(() => dir.remove());

const inSkins = (...parts: string[]) =>
  path.join(dir.options.skinsDir, ...parts);
const inPublic = (...parts: string[]) =>
  path.join(dir.options.publicDir, ...parts);

const changeSkin = (changes: Record<string, unknown>, id = 'test-dark') => {
  const file = inSkins(id, 'skin.json');
  const skin = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, JSON.stringify({ ...skin, ...changes }));
};

it('copies each skin and writes the same manifest for the site and the app', () => {
  const manifest = buildSkins(dir.options);

  expect(manifest.defaultSkin).toBe('house');
  // Sorted by year.
  expect(manifest.skins.map(skin => skin.id)).toEqual(['test-dark', 'house']);
  expect(manifest.skins[0]).toEqual({
    id: 'test-dark',
    name: 'Test dark',
    era: 'Test era',
    year: 1984,
    modes: ['dark'],
    status: 'draft',
    stylesheet: expect.stringMatching(
      /^\/skins\/test-dark\/skin\.css\?v=[0-9a-f]{10}$/
    ),
  });
  ['skin.css', 'skin.json', 'assets/mono.woff2'].forEach(file =>
    expect(fs.existsSync(inPublic('skins', 'test-dark', file))).toBe(true)
  );
  [inPublic('skins', 'index.json'), dir.options.generatedFile].forEach(file =>
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual(manifest)
  );
});

it('passes the names of the looks on to the app', () => {
  changeSkin({ modes: ['light', 'dark'], looks: ['green', 'amber'] });
  expect(buildSkins(dir.options).skins[0].looks).toEqual(['green', 'amber']);
});

it('works without base.css and copies it when it exists', () => {
  expect(buildSkins(dir.options).baseStylesheet).toBeNull();

  fs.writeFileSync(inSkins('base.css'), ':where(.ornament) { display: none }');
  expect(buildSkins(dir.options).baseStylesheet).toMatch(
    /^\/skins\/base\.css\?v=/
  );
  expect(fs.existsSync(inPublic('skins', 'base.css'))).toBe(true);
});

it('changes the stylesheet URL with its content and removes old files', () => {
  const before = buildSkins(dir.options).skins[0].stylesheet;
  fs.appendFileSync(inSkins('test-dark', 'skin.css'), '/* changed */');
  expect(buildSkins(dir.options).skins[0].stylesheet).not.toBe(before);

  fs.rmSync(inSkins('test-dark'), { recursive: true });
  buildSkins(dir.options);
  expect(fs.existsSync(inPublic('skins', 'test-dark', 'skin.css'))).toBe(false);
});

it.each([
  [{}, true],
  [{ NODE_ENV: 'development' }, true],
  [{ NODE_ENV: 'production' }, false],
  [{ NODE_ENV: 'production', SKIN_DRAFTS: '0' }, false],
  [{ NODE_ENV: 'production', SKIN_DRAFTS: '1' }, true],
])('with the environment %p, includes drafts: %p', (env, expected) => {
  expect(includesDrafts(env)).toBe(expected);
});

describe('without drafts', () => {
  const build = () => buildSkins({ ...dir.options, drafts: false });

  it('leaves a draft out of every output and removes its old files', () => {
    buildSkins({ ...dir.options, drafts: true });
    const manifest = build();

    expect(manifest.skins.map(skin => skin.id)).toEqual(['house']);
    expect(fs.readdirSync(inPublic('skins')).sort()).toEqual([
      'house',
      'index.json',
    ]);
    [inPublic('skin-boot.js'), dir.options.generatedFile].forEach(file =>
      expect(fs.readFileSync(file, 'utf8')).not.toContain('test-dark')
    );
  });

  it('keeps a frozen skin', () => {
    changeSkin({ status: 'frozen' });
    expect(build().skins.map(skin => skin.id)).toEqual(['test-dark', 'house']);
  });

  it('keeps the default skin when it is a draft', () => {
    changeSkin({ status: 'draft' }, 'house');
    expect(build().skins.map(skin => skin.id)).toEqual(['house']);
  });
});

it.each([
  ['looks in a skin with one mode', { looks: ['a', 'b'] }, '"looks" must be'],
  [
    'one look',
    { modes: ['light', 'dark'], looks: ['green'] },
    '"looks" must be two names',
  ],
  ['a folder that differs from the id', { id: 'other' }, '"id" is "other"'],
  ['an invalid id', { id: 'Test_Dark' }, '"id" must match'],
  ['an unknown mode', { modes: ['sepia'] }, '"modes" must be one of'],
  ['no mode', { modes: [] }, '"modes" must be one of'],
  ['an unknown status', { status: 'done' }, '"status" must be one of'],
  ['a newer contract', { contract: 99 }, '"contract" must be an integer'],
  ['a long name', { name: 'x'.repeat(41) }, '"name" must be text'],
  ['HTML in the notes', { notes: 'a <b>b</b>' }, '"notes" must be plain text'],
  ['a missing field', { era: undefined }, '"era" is missing'],
  ['an extra field', { author: 'me' }, '"author" is not an allowed field'],
  [
    'a font outside assets/',
    { fonts: [{ file: 'assets/../../x.woff2' }] },
    '"file" must be a path in assets/',
  ],
  [
    'a font file that does not exist',
    { fonts: [{ file: 'assets/none.woff2' }] },
    'assets/none.woff2 does not exist',
  ],
])('rejects %s and writes nothing', (_, changes, message) => {
  changeSkin(changes);

  expect(() => buildSkins(dir.options)).toThrow(message);
  expect(() => buildSkins(dir.options)).toThrow('skins/test-dark: ');
  expect(fs.existsSync(dir.options.publicDir)).toBe(false);
});

it('rejects broken JSON and a missing default skin', () => {
  fs.writeFileSync(inSkins('test-dark', 'skin.json'), '{');
  fs.rmSync(inSkins('house'), { recursive: true });
  expect(() => buildSkins(dir.options)).toThrow(
    /skins\/test-dark: cannot read skin\.json[\s\S]*skins\/house: the default skin does not exist/
  );
});

it('rejects a skin without a stylesheet', () => {
  fs.rmSync(inSkins('house', 'skin.css'));
  expect(() => buildSkins(dir.options)).toThrow(
    'skins/house: skin.css does not exist'
  );
});
