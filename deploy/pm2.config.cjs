// PM2 processes for the live site, run by the site user's own PM2 (not root's). See docs/launch.md.
//   swb-site       the Next.js site on 127.0.0.1:SITE_PORT, serving the release in FRONTEND_RELEASE
//   swb-queue      Laravel queue worker (lead emails, page refreshes, image sizes)
//   swb-scheduler  Laravel scheduler (data retention and other daily jobs)
// Settings come from .env.production in the repository folder; scripts/ops/deploy.sh reloads this file.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function readEnv(file) {
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
    env[m[1]] = value;
  }
  return env;
}

const env = readEnv(path.join(root, '.env.production'));
if (!env.FRONTEND_RELEASE) throw new Error('FRONTEND_RELEASE is empty in .env.production: run scripts/ops/deploy.sh');

const node = path.join(env.NODE_DIR, 'node');
const php = env.PHP_BIN;
const logs = path.join(root, 'backend', 'storage', 'logs');

module.exports = {
  apps: [
    {
      name: 'swb-site',
      cwd: path.join(root, 'frontend'),
      script: 'node_modules/next/dist/bin/next',
      // "localhost", not 127.0.0.1: Next.js compares this name with its own URL when proxy.ts shows the
      // not-found page, and a mismatch answers 500 instead of 404. ipv4first keeps it on 127.0.0.1.
      args: `start -H localhost -p ${env.SITE_PORT}`,
      interpreter: node,
      interpreter_args: '--dns-result-order=ipv4first',
      env: {
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
        NEXT_DIST_DIR: `builds/${env.FRONTEND_RELEASE}`,
        CMS_API_URL: env.CMS_API_URL,
        SITE_URL: env.SITE_URL,
        ROBOTS_ALLOW_INDEXING: env.ROBOTS_ALLOW_INDEXING,
        REVALIDATE_SECRET: env.REVALIDATE_SECRET,
      },
      max_memory_restart: '1G',
      kill_timeout: 5000,
      out_file: '/dev/null',
      error_file: path.join(logs, 'site-errors.log'),
      time: true,
    },
    {
      name: 'swb-queue',
      cwd: path.join(root, 'backend'),
      script: 'artisan',
      args: 'queue:work --tries=3 --timeout=90 --max-time=3600 --sleep=3',
      interpreter: php,
      interpreter_args: '-d memory_limit=512M',
      kill_timeout: 95000,
      // One line per job on stdout: dropped. Failures are in Laravel's own log and failed_jobs.
      out_file: '/dev/null',
      error_file: path.join(logs, 'queue-errors.log'),
      time: true,
    },
    {
      name: 'swb-scheduler',
      cwd: path.join(root, 'backend'),
      script: 'artisan',
      args: 'schedule:work',
      interpreter: php,
      out_file: '/dev/null',
      error_file: path.join(logs, 'scheduler-errors.log'),
      time: true,
    },
  ],
};
