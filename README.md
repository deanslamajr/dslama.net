# dslama.net

The personal site of Dean Slama Jr. It has four pages: about, posts, projects, and readings. It is a Next.js 16 app with React 19, TypeScript, and Grommet. A GraphQL API in the same app reads and writes a Postgres database through Prisma 5. Each page has a browser editor that anyone can open. Only a logged-in account can save.

## Local setup

You need Node 22.23.4 (see `.nvmrc`), nvm, and Docker.

1. Select the Node version: `nvm use`
2. Start Postgres 17 on `localhost:5433`: `docker compose up -d --wait postgres`
3. Create the env file: `cp .env.example .env`
4. In `.env`, set `SESSION_COOKIE_SECRET` to the output of `openssl rand -base64 32`. The app refuses to start with the example value.
5. Install the dependencies: `npm ci`
6. Create the tables: `npx prisma migrate deploy`
7. Generate the GraphQL types: `npm run codegen`
8. Create a login account (see "Accounts" below).

## Commands

| Task | Command |
|---|---|
| Dev server with codegen and typecheck in watch mode | `npm run dev` |
| Dev server with the Node inspector on port 9229 | `npm run dev:debug` |
| Generate GraphQL types and hooks | `npm run codegen` |
| Check the skins and copy them to `public/`, drafts included | `npm run skins:build` |
| Lint | `npm run lint` |
| Lint and fix | `npm run lint:fix` |
| Typecheck (run `npm run codegen` first) | `npm run typecheck` |
| Unit and component tests | `npm test` |
| Integration tests against the local Postgres | `npm run test:integration` |
| Production build, without draft skins | `npm run build` |
| Check the built pages against the Content Security Policy | `npm run check:csp` |
| Start the built server against the test database and check that pages hold data | `npm run smoke:server` |
| Screenshot and accessibility tests of the skins, in Docker (makes its own build) | `npm run test:skins` |
| Serve the production build on port 8080 | `npm start` |
| Prisma Studio on port 5555 | `npm run studio` |
| Drop the local database and replay all migrations | `npm run migrate` |

`npm run test:integration` creates the database `dslama_test` on `localhost:5433`, applies the migrations, and empties its tables before each test. It does not touch the `dslama` database. It refuses any other host, any other port, and any database name that does not end in `_test`. The `TEST_DB_*` variables in `test/database.js` change the target.

`npm run migrate` deletes all data. If `DATABASE_URL_LOCAL_USE_ONLY` does not point at the local database on port 5433, it refuses to run.

## Skin tests

`npm run test:skins` (`scripts/test-skins.js`) takes screenshots of the four pages and the 404 page, at 1280 and 390 pixels wide and at most 3000 pixels high, in each mode that a skin declares. It compares them with the references in `test/skins/screenshots/<skin>/<mode>/`, and it runs axe on each page at 1280. `npm run test:skins -- <skin-id>` tests one skin. The command first makes a production build with the draft skins and the skin picker, and that build replaces the one in `.next`. It then empties `dslama_test`, seeds it with `test/fixtures/live-content.json`, starts a copy of the build on port 8082, and runs Playwright in the official Docker image of the pinned `@playwright/test` version, so fonts render the same on every machine. The command takes no lock. If several agents share the machine, wrap it in the machine's browser lock and the database lock.

The suite reads `id`, `modes`, and `status` from each `skins/*/skin.json`. A `frozen` skin fails on a screenshot difference, on a page that shows another skin or mode, and on a serious or critical axe violation. A `draft` skin never fails, and the run only lists its findings. The `house` skin is frozen, because it is the default look of the site.

The suite also checks the header bar, the footer bar and the skin picker on `/readings` (`test/skins/bars.spec.ts`): the controls stay on screen, the focus is never under a bar, and the panel opens inside the screen. `npm run test:skins -- --bars [skin-id]` runs only these checks, which leave screenshots in `test/skins/results/bars/`. After a change of a `skin.css` only, skip the build: `SKIN_DRAFTS=1 npm run skins:build && node scripts/test-skins.js --bars [skin-id]`.

While `skins/` holds no skin, the suite tests the plain site as `reference-today`, whose axe violations are only listed. The HTML report, the difference images, and the axe results are in `test/skins/results/` (gitignored).

To update the references after an intended change, run `npm run test:skins -- --update [skin-id]`, look at the changed images, and commit them. In a screenshot of a long page, the footer bar is at the bottom of the first screen, not at the end of the image. `node scripts/compare-skin-screenshots.js <skinA> <skinB>` compares the references of two skins and writes difference images to `test/skins/results/diff/`.

`test/skins/remote-image.png` replaces every image from another host, and the browser clock is fixed, so a run does not depend on the network or the date. The build for the tests sets `NEXT_PUBLIC_BUILD_DATE=2026-01-01`, because a skin can show the day of the build.

## Night mode

The site follows the system light or dark setting. The mode button in the navbar switches the mode and stores the choice in the browser. A small script sets the mode before the first paint, so a visitor in dark mode does not see the light page first. If a skin has only one mode, the page shows that mode and no button.

## Skins

A skin is a stylesheet for the whole site. `skins/CONTRACT.md` describes the markup that a skin can use. Open a page with `?skin=<id>` to select a skin. The browser stores the choice.

To add a skin:

1. Create the folder `skins/<id>/` with `skin.json` and `skin.css`. Put fonts and images in `skins/<id>/assets/`. The folder name and the `id` in `skin.json` must be the same.
2. Run `npm run skins:build`. It checks each `skin.json` and stops with a message if a file is wrong.
3. Run `npm run dev` and open `/?skin=<id>`.

`npm run skins:build` copies the skins to `public/skins/`. It also writes `public/skin-boot.js` and `src/generated/skins.json`. Git ignores all three. The `dev`, `dev:debug`, `build`, `typecheck`, `test` and `test:skins` scripts run it first. If you change a skin while the dev server runs, run `npm run skins:build` again and reload the page.

`skin-boot.js` runs before the first paint. It takes the skin from `?skin=`, then from the stored choice, and then uses the `house` skin. If the site does not have the stored skin, the script removes that choice. Without JavaScript, the page shows the `house` skin.

### Draft skins and production

A skin has the status `draft` or `frozen` in its `skin.json`. A production build holds only the frozen skins and the default skin (`house`). The files of a draft are not in the build, and `?skin=<draft>` shows the `house` skin.

| Command | Draft skins |
|---|---|
| `npm run dev`, `npm run dev:debug`, `npm run skins:build` | Yes |
| `npm run build` | No |
| `SKIN_DRAFTS=1 npm run build` | Yes |
| `npm run test:skins` | Yes |

`npm run typecheck` and `npm test` also write the drafts to `public/`. To serve a production build with `npm start`, run `npm run build` last.

### Skin picker

The footer bar can show a skin picker: a button with the name of the skin, a panel that lists the skins by era, and buttons for the previous, the next and a random skin. It offers only the skins that the build holds. While the picker is off, the footer is not a bar and stays at the end of the page. It is off by default. To turn it on, set `NEXT_PUBLIC_SKIN_PICKER=1` in `.env` or in the command, for `npm run build` or `npm run dev`.

### Skin flags in the production image

The build reads `SKIN_DRAFTS` and `NEXT_PUBLIC_SKIN_PICKER`. The running server does not, so a variable on the server changes nothing.

The production image runs its own `npm run build` and does not get `.env`. It uses a flag only if the image build passes it to that command, as a build argument. The Dockerfile is outside this repository, and today it passes neither flag. A flag in the shell that runs `npm run publish:*` changes only the local build.

With neither flag, a production build has no picker. While every other skin is a draft, it serves only the `house` skin.

### Build date

Each page carries the day of the build, which a skin can show (`skins/CONTRACT.md`, section 7.5). `next.config.js` sets it to the current day in UTC. To use another day, set `NEXT_PUBLIC_BUILD_DATE=YYYY-MM-DD` in the command, for `npm run build` or `npm run dev`.

### Skin lab

`npm run dev`, then open `/skin-lab?skin=<id>`. The lab shows the four pages and the 404 page of one skin in frames that are 1280 px wide (scaled to fit) and 390 px wide. A production build answers 404 for `/skin-lab`.

The frames load the real routes with `?skin=<id>`, and the boot script stores that choice. So the skin that you view in the lab becomes your own choice on that dev server, until you choose another. The light and dark switch, which shows only for a skin with both modes, stores the mode in the same way as the toggle on the site.

## Edit mode

1. Open a page, for example `/` or `/posts`.
2. Click the site title in the navbar, or focus it with Tab and press Enter. The page editor opens.
3. Change the content and click Save. If you are not logged in, the login form appears. Log in, then save again.
   The pages are static and refresh every 60 seconds. Other visitors see a save after at most about 60 seconds.
4. To log in before you edit, open `/login`. While you are logged in, the navbar shows a logout button.
5. To go back to an earlier version, click Show history at the bottom of the editor, then Restore on a version, then Restore again to confirm. The restore saves that version as a new version, so nothing is lost. It needs a login.

To import many items at once, set `window.__inputFromConsole = { posts: [...], projects: [...], readings: [...] }` in the browser console before you open the editor. Dates are epoch milliseconds. The editor fills the list with the items that have the right shape.

## Prune old versions

Every save adds a page version, and old versions stay. The prune script deletes all but the newest versions of each page type, with their child rows, in one transaction. It keeps 20 by default. Without `--apply`, it only prints what it would delete.

```sh
DATABASE_URL=postgresql://dslama:dslama-local-only@localhost:5433/dslama node scripts/prune-versions.js
DATABASE_URL=postgresql://dslama:dslama-local-only@localhost:5433/dslama node scripts/prune-versions.js --keep 20 --apply
```

The history panel in the editor lists the newest 20 versions, so the default keeps every version that the panel can restore.

## Accounts

There is no signup flow. Create an account, or reset its password, with the script. It prompts for the username and hides the password, which must have at least 12 characters.

```sh
DATABASE_URL=postgresql://dslama:dslama-local-only@localhost:5433/dslama node scripts/create-account.js
DATABASE_URL=postgresql://dslama:dslama-local-only@localhost:5433/dslama node scripts/create-account.js --reset-password
```

A password reset ends every session of that account. To end the sessions without a reset, run this SQL:

```sql
UPDATE "Account" SET "sessionVersion" = "sessionVersion" + 1 WHERE username = '<username>';
```

## Schema changes

`prisma/schema.prisma` holds the models. The Prisma CLI reads the database URL from `DATABASE_URL_LOCAL_USE_ONLY` in `.env`. The app builds its URL at runtime from the `DB_*` variables.

1. Change `prisma/schema.prisma`.
2. Create and apply the migration: `npx prisma migrate dev --name <descriptive-name>`
3. Update the Prisma client: `npx prisma generate`

Never put a remote database URL in `.env`. To migrate production, follow the operator procedure (port-forward and an inline `DATABASE_URL_LOCAL_USE_ONLY`).

## Deploy

1. If the schema changed, migrate the production database first.
2. Run `npm run publish:patch` (or `publish:minor`, `publish:major`). It runs the build, bumps the version with a commit and a tag, and pushes the image tagged with `git describe`.
3. Push the commit and the tag: `git push origin master "$(git describe)"`
4. Point the Kubernetes manifest in the deployment repository at the new tag and apply it.

The image holds `.next/standalone`, the files that the server loads, which `next build` traces from the code. It does not hold all production dependencies. The image replaces the generated `server.js` with the repository's `server.js` and adds `env-config.js`, `.next/static`, and `public`. To test that layout locally after a build, copy it the same way into a directory, then run `node scripts/smoke-server.js <directory>`.
