import { describe, expect, it } from 'bun:test';

import {
  findHookBypass,
  parseGitInvocations,
  publishesChanges,
  splitShellSegments,
} from '../git-command';

describe('splitShellSegments', () => {
  it('separa comandos encadeados e respeita aspas', () => {
    expect(splitShellSegments('git add . && git commit -m "feat: a; b"')).toEqual([
      ['git', 'add', '.'],
      ['git', 'commit', '-m', 'feat: a; b'],
    ]);
  });

  it('mantém barras invertidas de caminhos do Windows', () => {
    expect(splitShellSegments('"C:\\Program Files\\Git\\cmd\\git.exe" push')).toEqual([
      ['C:\\Program Files\\Git\\cmd\\git.exe', 'push'],
    ]);
  });
});

describe('parseGitInvocations', () => {
  it('ignora opções globais antes do subcomando', () => {
    expect(parseGitInvocations('git -C ../app --no-pager -c user.name=x push origin')).toEqual([
      { subcommand: 'push', args: ['origin'], configOverrides: ['user.name=x'] },
    ]);
  });
});

describe('findHookBypass', () => {
  it.each([
    'git commit -m "fix: corrige upload"',
    'git commit -am "chore: ajusta"',
    'git commit -m "-n"',
    'git commit -m "menciona --no-verify na mensagem"',
    'git commit --message "--no-verify" --author "A <a@a.com>"',
    'git commit -m "docs: explica por que não usar git push --no-verify"',
    'bash -c "git commit -m \'feat: x\'"',
    'git push --no-ver',
    'git push origin fix/upload',
    'git push -n origin master',
    'git push -u origin HEAD',
    'git log --oneline -n 5',
    'git config --get core.hooksPath',
    'git config core.hooksPath',
    'echo LEFTHOOK=0',
    'LEFTHOOK=0 git status',
    'gitleaks git --staged --redact',
    'bun run check',
  ])('permite %p', (command) => {
    expect(findHookBypass(command)).toBeNull();
  });

  it.each([
    ['git commit --no-verify -m "x"', '`--no-verify`'],
    ['git commit -m "x" --no-verify', '`--no-verify`'],
    ['git commit -n -m "x"', '`-n` (`--no-verify`)'],
    ['git commit -nm "x"', '`-n` (`--no-verify`)'],
    ['git commit -anm "x"', '`-n` (`--no-verify`)'],
    ['git push --no-verify origin master', '`--no-verify`'],
    ['git merge --no-verify feat/x', '`--no-verify`'],
    ['git commit --no-veri -m "x"', '`--no-verify`'],
    ['bash -c "git commit --no-verify -m x"', '`--no-verify`'],
    ["sh -lc 'git push --no-verify'", '`--no-verify`'],
    ['powershell -NoProfile -Command "git push --no-verify"', '`--no-verify`'],
    ['bash -c "LEFTHOOK=0 git push"', 'desligar o lefthook por variável de ambiente'],
    ['git add . && git commit --no-verify -m "x"', '`--no-verify`'],
    ['"C:\\Program Files\\Git\\cmd\\git.exe" commit --no-verify -m x', '`--no-verify`'],
    ['git -c core.hooksPath=/dev/null commit -m "x"', '`-c core.hooksPath`'],
    ['git config core.hooksPath /tmp/sem-hooks', 'alterar `core.hooksPath`'],
    ['git config --unset core.hooksPath', 'alterar `core.hooksPath`'],
    ['LEFTHOOK=0 git push', 'desligar o lefthook por variável de ambiente'],
    ['LEFTHOOK=false git commit -m "x"', 'desligar o lefthook por variável de ambiente'],
    ['$env:LEFTHOOK=0; git commit -m "x"', 'desligar o lefthook por variável de ambiente'],
    ['LEFTHOOK_EXCLUDE=check git push', 'desligar o lefthook por variável de ambiente'],
    ['HUSKY=0 git commit -m "x"', 'desligar o lefthook por variável de ambiente'],
  ])('bloqueia %p', (command, reason) => {
    expect(findHookBypass(command)).toBe(reason);
  });
});

describe('publishesChanges', () => {
  it('reconhece commit e push, inclusive encadeados', () => {
    expect(publishesChanges('git add -A && git commit -m "x"')).toBe(true);
    expect(publishesChanges('git push')).toBe(true);
  });

  it('ignora comandos git só de leitura', () => {
    expect(publishesChanges('git status && git diff --stat')).toBe(false);
  });
});
