import fs from 'fs';
import os from 'os';
import path from 'path';

const ROOT = path.join(__dirname, '..');

// A skins folder with the real house skin and the one-mode fixture skin.
export const createSkinsDir = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skins-'));
  const skinsDir = path.join(dir, 'skins');
  fs.cpSync(path.join(ROOT, 'skins', 'house'), path.join(skinsDir, 'house'), {
    recursive: true,
  });
  fs.cpSync(path.join(ROOT, 'test', 'fixtures', 'skins'), skinsDir, {
    recursive: true,
  });
  return {
    options: {
      skinsDir,
      publicDir: path.join(dir, 'public'),
      generatedFile: path.join(dir, 'skins.json'),
    },
    remove: () => fs.rmSync(dir, { recursive: true }),
  };
};
