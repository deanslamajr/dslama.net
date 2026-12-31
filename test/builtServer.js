/* eslint-disable @typescript-eslint/no-var-requires */
// Shared by scripts/smoke-server.js and scripts/test-skins.js: prepare the
// local test database from test/database.js and run the built server against it.
const crypto = require('crypto');
const { execSync, spawn } = require('child_process');
const { PrismaClient } = require('@prisma/client');
const { parts, url, assertTestDatabase } = require('./database');

const READY_TIMEOUT_MS = 90000;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Migrates the test database, empties the content tables, and calls
// `seed(prisma)`. The pages show child rows in the order in which Postgres
// stores them. TRUNCATE gives the tables fresh storage, so the same seed always
// gives the same order. DELETE leaves gaps, which later rows can fill.
const seedTestDatabase = async seed => {
  assertTestDatabase();
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL_LOCAL_USE_ONLY: url },
    stdio: 'inherit',
  });
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  try {
    await prisma.$executeRaw`TRUNCATE "Link", "Post", "Project", "Reading",
      "AboutPage", "PostsPage", "ProjectsPage", "ReadingsPage" RESTART IDENTITY`;
    await seed(prisma);
  } finally {
    await prisma.$disconnect();
  }
};

const startServer = ({ dir, port, env = {} }) =>
  spawn('node', ['server.js'], {
    cwd: dir,
    env: {
      ...process.env,
      ...parts,
      NODE_ENV: 'production',
      PORT: String(port),
      SESSION_COOKIE_SECRET: crypto.randomBytes(32).toString('base64'),
      ...env,
    },
    stdio: ['ignore', 'inherit', 'inherit'],
  });

const waitForReady = async (server, base) => {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`The server exited with code ${server.exitCode}`);
    }
    try {
      const response = await fetch(`${base}/api/ready`);
      if (response.ok) return;
    } catch (error) {
      // not listening yet
    }
    await sleep(1000);
  }
  throw new Error(`/api/ready did not answer 200 in ${READY_TIMEOUT_MS} ms`);
};

module.exports = { seedTestDatabase, startServer, waitForReady };
