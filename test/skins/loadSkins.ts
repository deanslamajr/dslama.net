import fs from 'fs';
import path from 'path';

export type Mode = 'light' | 'dark';

export type Skin = {
  id: string;
  modes: Mode[];
  // A screenshot difference fails the run.
  isStrict: boolean;
  // A serious or critical axe violation fails the run.
  isAxeStrict: boolean;
  // The value for ?skin= and localStorage.skin, or null for the plain site.
  param: string | null;
};

const SKINS_DIR = path.resolve(__dirname, '../../skins');

// While there are no skins, the suite records the site as it is. The first
// skin (house) is compared with these screenshots.
const REFERENCE_TODAY: Skin = {
  id: 'reference-today',
  modes: ['light', 'dark'],
  isStrict: true,
  isAxeStrict: false,
  param: null,
};

const readSkin = (file: string): Skin => {
  const { id, modes, status } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const isValid =
    typeof id === 'string' &&
    Array.isArray(modes) &&
    modes.length > 0 &&
    modes.every(mode => mode === 'light' || mode === 'dark') &&
    (status === 'draft' || status === 'frozen');
  if (!isValid) {
    throw new Error(`${file} needs an id, modes, and a status`);
  }
  const isFrozen = status === 'frozen';
  return { id, modes, isStrict: isFrozen, isAxeStrict: isFrozen, param: id };
};

export const loadSkins = (onlyId?: string): Skin[] => {
  const folders = fs.existsSync(SKINS_DIR) ? fs.readdirSync(SKINS_DIR) : [];
  const files = folders
    .map(folder => path.join(SKINS_DIR, folder, 'skin.json'))
    .filter(file => fs.existsSync(file));
  const skins = files.length ? files.map(readSkin) : [REFERENCE_TODAY];
  const selected = onlyId ? skins.filter(({ id }) => id === onlyId) : skins;
  if (!selected.length) {
    throw new Error(
      `No skin "${onlyId}". Skins: ${skins.map(({ id }) => id).join(', ')}`
    );
  }
  return selected;
};
