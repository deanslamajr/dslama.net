/* eslint-disable @typescript-eslint/no-var-requires */
// Screenshot and accessibility tests for the skins. Run it after
// `npm run build`. It empties the test database from test/database.js, seeds it
// with test/fixtures/live-content.json, starts the standalone build, and runs
// Playwright in its official Docker image, so fonts render the same everywhere.
// Usage: node scripts/test-skins.js [--update] [skin-id]
const { execFileSync, spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { version } = require('@playwright/test/package.json');
const {
  seedTestDatabase,
  startServer,
  waitForReady,
} = require('../test/builtServer');
const content = require('../test/fixtures/live-content.json');

const ROOT = path.resolve(__dirname, '..');
const PORT = 8082;
const IMAGE = `mcr.microsoft.com/playwright:v${version}-noble`;
const CONTAINER = `test-skins-${process.pid}`;
const CONFIG = 'test/skins/playwright.config.ts';

const args = process.argv.slice(2);
const update = args.includes('--update');
const [skinId] = args.filter(arg => !arg.startsWith('--'));

const toRows = (rows, dateFields) =>
  rows.map(row => ({
    ...row,
    ...Object.fromEntries(dateFields.map(f => [f, new Date(row[f])])),
  }));

const seed = async prisma => {
  const { aboutPage, postsPage, projectsPage, readingsPage } = content;
  await prisma.aboutPage.create({
    data: { ...aboutPage, links: { create: aboutPage.links } },
  });
  await prisma.postsPage.create({
    data: {
      ...postsPage,
      posts: { create: toRows(postsPage.posts, ['originalPublishDate']) },
    },
  });
  await prisma.projectsPage.create({
    data: {
      ...projectsPage,
      projects: {
        create: toRows(projectsPage.projects, ['originalPublishDate']),
      },
    },
  });
  await prisma.readingsPage.create({
    data: {
      ...readingsPage,
      readings: {
        create: toRows(readingsPage.readings, ['foundDate', 'publishDate']),
      },
    },
  });
};

// The same layout as the Docker image. A fresh copy also has no pages that an
// earlier server run rendered from other content.
const copyStandaloneBuild = () => {
  const standalone = path.join(ROOT, '.next/standalone');
  if (!fs.existsSync(standalone)) {
    throw new Error('No standalone build. Run `npm run build` first.');
  }
  // next build does not trace packages through a node_modules link.
  if (!fs.existsSync(path.join(standalone, 'node_modules/next'))) {
    throw new Error(
      'The standalone build holds no packages. If node_modules is a link, run `npm ci`, then `npm run build`.'
    );
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'test-skins-'));
  for (const [from, to] of [
    ['.next/standalone', '.'],
    ['.next/static', '.next/static'],
    ['public', 'public'],
    ['server.js', 'server.js'],
    ['env-config.js', 'env-config.js'],
  ]) {
    fs.cpSync(path.join(ROOT, from), path.join(dir, to), {
      recursive: true,
      verbatimSymlinks: true,
    });
  }
  return dir;
};

const pullImage = () => {
  try {
    execFileSync('docker', ['image', 'inspect', IMAGE], { stdio: 'ignore' });
  } catch (error) {
    execFileSync('docker', ['pull', IMAGE], { stdio: 'inherit' });
  }
};

// The container sees the repository at its host path. If node_modules is a link
// to another checkout, that directory is mounted too, so the link still works.
const startPlaywright = () => {
  const modules = fs.realpathSync(path.join(ROOT, 'node_modules'));
  const mounts = ['-v', `${ROOT}:${ROOT}`];
  if (!modules.startsWith(ROOT + path.sep)) {
    mounts.push('-v', `${modules}:${modules}:ro`);
  }
  return spawn(
    'docker',
    [
      ...['run', '--rm', '--init', '--ipc=host', '--name', CONTAINER],
      '--add-host=host.docker.internal:host-gateway',
      ...mounts,
      ...['-w', ROOT],
      ...['-e', `SKIN_BASE_URL=http://host.docker.internal:${PORT}`],
      ...['-e', `SKIN_ID=${skinId || ''}`],
      IMAGE,
      ...['node', 'node_modules/@playwright/test/cli.js', 'test'],
      ...['--config', CONFIG],
      ...['--update-snapshots', update ? 'all' : 'none'],
    ],
    { stdio: ['ignore', 'inherit', 'inherit'] }
  );
};

const main = async () => {
  const children = [];
  let dir;
  const cleanUp = () => {
    children.forEach(child => child.kill('SIGKILL'));
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  };
  ['SIGINT', 'SIGTERM'].forEach(signal =>
    process.on(signal, () => {
      // The container does not stop when only its docker command is killed.
      spawnSync('docker', ['rm', '--force', CONTAINER], { stdio: 'ignore' });
      cleanUp();
      process.exit(1);
    })
  );

  try {
    dir = copyStandaloneBuild();
    pullImage();
    await seedTestDatabase(seed);
    // The browser runs in UTC too, so server and browser format dates the same.
    const server = startServer({
      dir,
      port: PORT,
      env: { TZ: 'UTC', LOG_LEVEL: 'warn' },
    });
    children.push(server);
    await waitForReady(server, `http://127.0.0.1:${PORT}`);
    const playwright = startPlaywright();
    children.push(playwright);
    return await new Promise((resolve, reject) => {
      playwright.on('error', reject);
      playwright.on('exit', code => resolve(code === null ? 1 : code));
    });
  } catch (error) {
    console.error(error.message);
    return 1;
  } finally {
    cleanUp();
  }
};

main().then(code => process.exit(code));
