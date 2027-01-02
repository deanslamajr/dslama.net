/* eslint-disable @typescript-eslint/no-var-requires */
// Checks every skins/<id>/skin.json against skins/CONTRACT.md section 10.2 and
// writes the files that the site serves and imports:
//   public/skins/           each skin's files, base.css and index.json
//   public/skin-boot.js     the boot script with the skin list filled in
//   src/generated/skins.json  the same data as index.json, for the app
// All of them are gitignored. A production build leaves out the draft skins,
// except the default skin. SKIN_DRAFTS=1 keeps them.
// Usage: [NODE_ENV=production] [SKIN_DRAFTS=1] node scripts/build-skins.js
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TEMPLATE = path.join(__dirname, 'skin-boot.template.js');
const DEFAULT_SKIN = 'house';
// The newest version in skins/CONTRACT.md.
const CONTRACT_VERSION = 1;
const ID_PATTERN = /^[a-z][a-z0-9-]{1,31}$/;
const MODES = ['["light"]', '["dark"]', '["light","dark"]'];
const STATUSES = ['draft', 'frozen'];

const includesDrafts = env =>
  env.NODE_ENV !== 'production' || env.SKIN_DRAFTS === '1';

const isText = value => typeof value === 'string' && value.trim() !== '';
const isObject = value =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const FIELD_RULES = {
  contract: [
    value => Number.isInteger(value) && value >= 1 && value <= CONTRACT_VERSION,
    `must be an integer from 1 to ${CONTRACT_VERSION}`,
  ],
  id: [
    value => typeof value === 'string' && ID_PATTERN.test(value),
    `must match ${ID_PATTERN}`,
  ],
  name: [
    value => isText(value) && value.length <= 40,
    'must be text of 1 to 40 characters',
  ],
  era: [isText, 'must be text'],
  year: [Number.isInteger, 'must be an integer'],
  modes: [
    value => MODES.includes(JSON.stringify(value)),
    `must be one of ${MODES.join(', ')}`,
  ],
  status: [
    value => STATUSES.includes(value),
    `must be one of ${STATUSES.join(', ')}`,
  ],
  fonts: [Array.isArray, 'must be an array'],
  notes: [
    value =>
      typeof value === 'string' &&
      value.length <= 400 &&
      !/<[a-z!/]/i.test(value),
    'must be plain text of 400 characters or fewer, without HTML',
  ],
};
// A skin can leave these out.
const OPTIONAL_FIELD_RULES = {
  looks: [
    (value, skin) =>
      Array.isArray(value) &&
      value.length === 2 &&
      value.every(name => isText(name) && name.length <= 20) &&
      Array.isArray(skin.modes) &&
      skin.modes.length === 2,
    'must be two names of 1 to 20 characters, in a skin with two modes',
  ],
};
const FONT_FIELDS = ['family', 'file', 'weight', 'style', 'license'];

const checkFields = (value, fields, prefix, optional = []) => [
  ...fields
    .filter(field => !(field in value))
    .map(field => `${prefix}"${field}" is missing`),
  ...Object.keys(value)
    .filter(field => !fields.includes(field) && !optional.includes(field))
    .map(field => `${prefix}"${field}" is not an allowed field`),
];

const checkFont = (font, index, skinDir) => {
  const prefix = `fonts[${index}]: `;
  if (!isObject(font)) return [`${prefix}must be an object`];
  const problems = checkFields(font, FONT_FIELDS, prefix);
  FONT_FIELDS.filter(field => field in font && !isText(font[field])).forEach(
    field => problems.push(`${prefix}"${field}" must be text`)
  );
  if (isText(font.file)) {
    const inAssets =
      font.file.startsWith('assets/') && !font.file.split('/').includes('..');
    if (!inAssets) {
      problems.push(`${prefix}"file" must be a path in assets/`);
    } else if (!fs.existsSync(path.join(skinDir, font.file))) {
      problems.push(`${prefix}${font.file} does not exist`);
    }
  }
  return problems;
};

// Returns the skin and a list of problems, empty for a good skin.
const readSkin = skinDir => {
  const folder = path.basename(skinDir);
  let skin;
  try {
    skin = JSON.parse(fs.readFileSync(path.join(skinDir, 'skin.json'), 'utf8'));
  } catch (error) {
    return { problems: [`cannot read skin.json: ${error.message}`] };
  }
  if (!isObject(skin)) return { problems: ['skin.json must hold an object'] };

  const problems = checkFields(
    skin,
    Object.keys(FIELD_RULES),
    '',
    Object.keys(OPTIONAL_FIELD_RULES)
  );
  Object.entries({ ...FIELD_RULES, ...OPTIONAL_FIELD_RULES }).forEach(
    ([field, [isValid, rule]]) => {
      if (field in skin && !isValid(skin[field], skin)) {
        problems.push(`"${field}" ${rule}`);
      }
    }
  );
  if (isText(skin.id) && skin.id !== folder) {
    problems.push(`"id" is "${skin.id}" but the folder is "${folder}"`);
  }
  if (Array.isArray(skin.fonts)) {
    skin.fonts.forEach((font, index) =>
      problems.push(...checkFont(font, index, skinDir))
    );
  }
  if (!fs.existsSync(path.join(skinDir, 'skin.css'))) {
    problems.push('skin.css does not exist');
  }
  return { skin, problems };
};

const listFiles = dir =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
        .map(entry =>
          path.relative(dir, path.join(entry.parentPath, entry.name))
        )
    : [];

// Leaves an unchanged file alone, so a dev server does not reload for nothing.
const writeIfChanged = (file, content) => {
  const next = Buffer.from(content);
  if (fs.existsSync(file) && fs.readFileSync(file).equals(next)) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, next);
};

// The query changes with the content, so no cache serves an old stylesheet.
const versionedUrl = (url, content) =>
  `${url}?v=${crypto.createHash('sha256').update(content).digest('hex').slice(0, 10)}`;

const buildSkins = ({
  skinsDir = path.join(ROOT, 'skins'),
  publicDir = path.join(ROOT, 'public'),
  generatedFile = path.join(ROOT, 'src', 'generated', 'skins.json'),
  drafts = includesDrafts(process.env),
} = {}) => {
  const folders = fs
    .readdirSync(skinsDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);

  // Check everything, also a draft that is left out, before the first write.
  const results = folders.map(folder => ({
    folder,
    ...readSkin(path.join(skinsDir, folder)),
  }));
  const problems = results.flatMap(result =>
    result.problems.map(problem => `skins/${result.folder}: ${problem}`)
  );
  if (!folders.includes(DEFAULT_SKIN)) {
    problems.push(`skins/${DEFAULT_SKIN}: the default skin does not exist`);
  }
  if (problems.length > 0) throw new Error(problems.join('\n'));

  const outputs = new Map();
  const skins = results
    .filter(
      ({ skin }) =>
        drafts || skin.status === 'frozen' || skin.id === DEFAULT_SKIN
    )
    .map(({ folder, skin }) => {
      const source = path.join(skinsDir, folder);
      ['skin.json', 'skin.css']
        .concat(
          listFiles(path.join(source, 'assets')).map(file =>
            path.join('assets', file)
          )
        )
        .forEach(file =>
          outputs.set(
            path.join(folder, file),
            fs.readFileSync(path.join(source, file))
          )
        );
      const { id, name, era, year, modes, looks, status } = skin;
      const stylesheet = versionedUrl(
        `/skins/${id}/skin.css`,
        outputs.get(path.join(folder, 'skin.css'))
      );
      return { id, name, era, year, modes, looks, status, stylesheet };
    })
    .sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));

  let baseStylesheet = null;
  const baseFile = path.join(skinsDir, 'base.css');
  if (fs.existsSync(baseFile)) {
    const base = fs.readFileSync(baseFile);
    outputs.set('base.css', base);
    baseStylesheet = versionedUrl('/skins/base.css', base);
  }

  const manifest = { defaultSkin: DEFAULT_SKIN, baseStylesheet, skins };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  outputs.set('index.json', manifestJson);

  const outputDir = path.join(publicDir, 'skins');
  outputs.forEach((content, file) =>
    writeIfChanged(path.join(outputDir, file), content)
  );
  listFiles(outputDir)
    .filter(file => !outputs.has(file))
    .forEach(file => fs.rmSync(path.join(outputDir, file)));
  fs.readdirSync(outputDir, { withFileTypes: true })
    .filter(
      entry =>
        entry.isDirectory() && !skins.some(skin => skin.id === entry.name)
    )
    .forEach(entry =>
      fs.rmSync(path.join(outputDir, entry.name), { recursive: true })
    );

  const bootSkins = skins.map(({ id, modes, stylesheet }) => ({
    id,
    modes,
    stylesheet,
  }));
  writeIfChanged(
    path.join(publicDir, 'skin-boot.js'),
    fs
      .readFileSync(TEMPLATE, 'utf8')
      .replace('__DEFAULT_SKIN__', () => JSON.stringify(DEFAULT_SKIN))
      .replace('__SKINS__', () => JSON.stringify(bootSkins))
  );
  writeIfChanged(generatedFile, manifestJson);
  return manifest;
};

module.exports = { buildSkins, includesDrafts };

if (require.main === module) {
  try {
    const { skins } = buildSkins();
    console.log(`Skins: ${skins.map(skin => skin.id).join(', ')}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
