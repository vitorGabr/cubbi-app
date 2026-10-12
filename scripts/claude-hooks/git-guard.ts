import { join } from 'node:path';

import { findHookBypass, publishesChanges } from './git-command';
import { readHookInput, runGit, writeHookOutput } from './hook-io';

type PreToolUseInput = {
  cwd: string;
  tool_input: { command?: string };
};

const REQUIRED_HOOKS = ['pre-commit', 'pre-push'];

async function missingLefthookHooks(cwd: string) {
  const topLevel = (await runGit(cwd, ['rev-parse', '--show-toplevel']))?.trim();
  if (!topLevel || !(await Bun.file(join(topLevel, 'lefthook.yml')).exists())) return [];

  const hooksDir = (
    await runGit(cwd, ['rev-parse', '--path-format=absolute', '--git-path', 'hooks'])
  )?.trim();
  if (!hooksDir) return [];

  const missing: string[] = [];
  for (const hook of REQUIRED_HOOKS) {
    const file = Bun.file(join(hooksDir, hook));
    const installed = (await file.exists()) && (await file.text()).includes('lefthook');
    if (!installed) missing.push(hook);
  }
  return missing;
}

async function denialReason(command: string, cwd: string) {
  if (!/\bgit\b/i.test(command)) return null;

  const bypass = findHookBypass(command);
  if (bypass) {
    return [
      `Bloqueado: ${bypass} pula os quality gates do lefthook.`,
      'Corrija o que o hook apontou em vez de contorná-lo.',
      'Se o usuário quiser mesmo pular, ele pode rodar o comando por conta própria com `! <comando>`.',
    ].join(' ');
  }

  if (!publishesChanges(command)) return null;

  const missing = await missingLefthookHooks(cwd);
  if (missing.length === 0) return null;

  return [
    `Bloqueado: os hooks do lefthook (${missing.join(', ')}) não estão instalados neste clone,`,
    'então o commit/push sairia sem quality gates.',
    'Rode `bunx lefthook install` e tente de novo.',
  ].join(' ');
}

const input = await readHookInput<PreToolUseInput>();
const reason = await denialReason(input.tool_input.command ?? '', input.cwd);

if (reason) {
  writeHookOutput({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason,
    },
  });
}
