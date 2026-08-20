#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const MAIN_BRANCH = 'master';
const APP_CONFIG = 'app.config.ts';
const VERSION_RE = /^const VERSION = '(\d+\.\d+\.\d+)';$/m;

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function parseSemver(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value ?? '');
  return match ? match.slice(1, 4).map(Number) : null;
}

function isGreater(next, current) {
  for (let i = 0; i < 3; i++) {
    if (next[i] !== current[i]) return next[i] > current[i];
  }
  return false;
}

const version = process.argv[2];
const parsed = parseSemver(version);

if (!parsed) {
  fail('Informe a nova versão em semver. Ex.: bun run release:start 1.4.0');
}

if (git('status', '--porcelain') !== '') {
  fail(
    'A working tree tem mudanças não commitadas. Commite ou faça stash antes de abrir a release.',
  );
}

const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
if (branch !== MAIN_BRANCH) {
  fail(`A release sai de "${MAIN_BRANCH}", mas você está em "${branch}".`);
}

git('fetch', 'origin', MAIN_BRANCH);
if (git('rev-parse', 'HEAD') !== git('rev-parse', `origin/${MAIN_BRANCH}`)) {
  fail(`"${MAIN_BRANCH}" está fora de sincronia com origin. Rode git pull --ff-only antes.`);
}

// A versão semver mora no app.config.ts, em uma linha própria. Os números internos de build
// (versionCode/buildNumber) são do EAS, via appVersionSource remote.
const source = readFileSync(APP_CONFIG, 'utf8');
const match = VERSION_RE.exec(source);
const current = parseSemver(match?.[1]);

if (!current) {
  fail(`Não consegui ler a linha \`const VERSION = '<semver>';\` de ${APP_CONFIG}.`);
}

if (!isGreater(parsed, current)) {
  fail(`A versão ${version} não é maior que a atual ${match[1]}.`);
}

const releaseBranch = `release/${version}`;
const existing = git('branch', '--list', releaseBranch);
if (existing !== '') {
  fail(`A branch ${releaseBranch} já existe localmente.`);
}

writeFileSync(APP_CONFIG, source.replace(VERSION_RE, `const VERSION = '${version}';`));

git('checkout', '-b', releaseBranch);
git('add', APP_CONFIG);
git('commit', '-m', `chore(release): ${version}`);
git('push', '-u', 'origin', releaseBranch);

console.log(`\n✔ Release ${version} aberta em ${releaseBranch} e enviada para origin.`);
console.log('  O workflow Release já está buildando e enviando o Android para a Play Store.');
console.log(`  Para incluir o iOS: bunx eas workflow:run release.yml --input platform=all\n`);
