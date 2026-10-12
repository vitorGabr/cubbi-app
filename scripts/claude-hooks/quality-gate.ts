import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { $ } from 'bun';

import { summarizeCheckOutput } from './check-report';
import { readHookInput, runGit, writeHookOutput } from './hook-io';

type GateInput = {
  session_id: string;
  cwd: string;
  stop_hook_active?: boolean;
};

type GateState = {
  fingerprint: string;
};

const CHECK_SCRIPT = 'check';

const input = await readHookInput<GateInput>();
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
const statePath = join(tmpdir(), 'claude-quality-gate', `${input.session_id}.json`);

async function worktreeFingerprint() {
  const head = await runGit(projectDir, ['rev-parse', 'HEAD']);
  if (head === null) return null;

  const status =
    (await runGit(projectDir, ['status', '--porcelain=v1', '-z', '--untracked-files=all'])) ?? '';
  const diff = (await runGit(projectDir, ['diff', 'HEAD', '--no-ext-diff', '--binary'])) ?? '';
  const untrackedPaths = status
    .split('\0')
    .filter((entry) => entry.startsWith('?? '))
    .map((entry) => entry.slice(3));
  const untrackedHashes =
    untrackedPaths.length > 0
      ? ((await runGit(projectDir, ['hash-object', '--stdin-paths'], untrackedPaths.join('\n'))) ??
        '')
      : '';

  return createHash('sha256')
    .update(head)
    .update(status)
    .update(diff)
    .update(untrackedHashes)
    .digest('hex');
}

async function loadState(): Promise<GateState | null> {
  const file = Bun.file(statePath);
  return (await file.exists()) ? ((await file.json()) as GateState) : null;
}

async function saveState(state: GateState) {
  await mkdir(dirname(statePath), { recursive: true });
  await Bun.write(statePath, JSON.stringify(state));
}

async function runCheck() {
  const result = await $`bun run ${CHECK_SCRIPT} 2>&1`
    .cwd(projectDir)
    .env({ ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' })
    .nothrow()
    .quiet();
  return { passed: result.exitCode === 0, output: result.stdout.toString() };
}

async function snapshot() {
  const fingerprint = await worktreeFingerprint();
  if (fingerprint) await saveState({ fingerprint });
}

async function check() {
  const fingerprint = await worktreeFingerprint();
  if (!fingerprint) return;

  const state = await loadState();
  if (state?.fingerprint === fingerprint) return;

  const { passed, output } = await runCheck();
  if (passed) {
    await saveState({ fingerprint });
    return;
  }

  const { failed, report } = summarizeCheckOutput(output);

  if (input.stop_hook_active) {
    writeHookOutput({
      systemMessage: `Quality gate continua vermelho depois da tentativa de correção (${failed.join(', ')}). Rode \`bun run ${CHECK_SCRIPT}\` para ver os detalhes.`,
    });
    return;
  }

  console.error(
    [
      `O quality gate (\`bun run ${CHECK_SCRIPT}\`) falhou com as mudanças deste turno: ${failed.join(', ')}.`,
      'Corrija antes de encerrar. Não contorne o gate.',
      '',
      report,
    ].join('\n'),
  );
  process.exitCode = 2;
}

if (process.env.CLAUDE_QUALITY_GATE !== '0') {
  const mode = process.argv[2];
  if (mode === 'snapshot') await snapshot();
  if (mode === 'check') await check();
}
