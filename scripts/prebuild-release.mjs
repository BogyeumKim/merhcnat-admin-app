#!/usr/bin/env node
/**
 * Local release prebuild: `npm run prebuild:release` (extra args pass through, e.g. `-- --platform ios`).
 * `npx expo prebuild` always runs in development mode locally (SDK 58 sets NODE_ENV per command and only Expo Build uses
 * production), so it never reads `.env.production.local`. This loads that file into the environment with Node's built-in
 * `process.loadEnvFile` (existing shell variables win) so `app.config.ts` sees `EXPO_PUBLIC_SENTRY_DSN` and generates the
 * Sentry native init + `sentry.options.json`. Fails instead of silently building a release without native init.
 * EAS Build does not use this script (docs/architecture/api-conventions.md §9).
 */
import { spawnSync } from 'node:child_process';

const ENV_FILE = '.env.production.local';

function fail(message) {
  console.error(`prebuild:release: ${message}`);
  process.exit(1);
}

try {
  process.loadEnvFile(ENV_FILE);
} catch (error) {
  fail(`cannot read ${ENV_FILE} (${error.code ?? error.message}). Create it with EXPO_PUBLIC_SENTRY_DSN (see .env.example).`);
}
if (!process.env.EXPO_PUBLIC_SENTRY_DSN) fail(`EXPO_PUBLIC_SENTRY_DSN is missing or empty in ${ENV_FILE}.`);

const { status } = spawnSync('npx', ['expo', 'prebuild', '--clean', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(status ?? 1);
