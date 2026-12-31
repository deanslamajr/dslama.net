/* eslint-disable @typescript-eslint/no-var-requires */
// Compares the stored reference screenshots of two skins. It prints the share
// of differing pixels and writes images that mark them in red to
// test/skins/results/diff/.
// Usage: node scripts/compare-skin-screenshots.js <skinA> <skinB>
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const SKINS_TEST_DIR = path.join(__dirname, '../test/skins');
const SCREENSHOTS = path.join(SKINS_TEST_DIR, 'screenshots');

const listScreenshots = skin => {
  const dir = path.join(SCREENSHOTS, skin);
  if (!fs.existsSync(dir)) throw new Error(`No screenshots for "${skin}"`);
  return fs
    .readdirSync(dir, { recursive: true })
    .filter(file => file.endsWith('.png'));
};

const read = (skin, file) =>
  PNG.sync.read(fs.readFileSync(path.join(SCREENSHOTS, skin, file)));

// Puts the image at the top left of a transparent canvas, so that images of
// different sizes compare, and the area that only one has counts as different.
const pad = (image, width, height) => {
  const canvas = new PNG({ width, height });
  PNG.bitblt(image, canvas, 0, 0, image.width, image.height, 0, 0);
  return canvas;
};

const main = async () => {
  const [skinA, skinB] = process.argv.slice(2);
  if (!skinA || !skinB) {
    throw new Error('Usage: compare-skin-screenshots.js <skinA> <skinB>');
  }
  const { default: pixelmatch } = await import('pixelmatch');
  const inA = listScreenshots(skinA);
  const inB = listScreenshots(skinB);
  const outputDir = path.join(
    SKINS_TEST_DIR,
    'results/diff',
    `${skinA}-vs-${skinB}`
  );

  for (const file of [...new Set([...inA, ...inB])].sort()) {
    if (!inA.includes(file) || !inB.includes(file)) {
      console.log(`${file}: only in ${inA.includes(file) ? skinA : skinB}`);
      continue;
    }
    const a = read(skinA, file);
    const b = read(skinB, file);
    const width = Math.max(a.width, b.width);
    const height = Math.max(a.height, b.height);
    const diff = new PNG({ width, height });
    const differing = pixelmatch(
      pad(a, width, height).data,
      pad(b, width, height).data,
      diff.data,
      width,
      height,
      { threshold: 0.1 }
    );
    const output = path.join(outputDir, file);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, PNG.sync.write(diff));

    const share = ((100 * differing) / (width * height)).toFixed(2);
    const size =
      a.width === b.width && a.height === b.height
        ? 'same size'
        : `${a.width}x${a.height} and ${b.width}x${b.height}`;
    console.log(`${file}: ${share}% differ, ${size}`);
  }
  console.log(`Diff images: ${path.relative(process.cwd(), outputDir)}`);
};

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
