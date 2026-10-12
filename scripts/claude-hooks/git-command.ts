export type GitInvocation = {
  subcommand: string;
  args: string[];
  configOverrides: string[];
};

const SEGMENT_SEPARATORS = new Set([';', '&', '|', '(', ')', '`', '\n', '\r']);

const GLOBAL_OPTIONS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace']);

const HOOKED_SUBCOMMANDS = new Set([
  'commit',
  'push',
  'merge',
  'rebase',
  'cherry-pick',
  'revert',
  'am',
]);

const OPTIONS_WITH_VALUE: Record<string, Set<string>> = {
  commit: new Set([
    '-m',
    '--message',
    '-F',
    '--file',
    '-C',
    '--reuse-message',
    '-c',
    '--reedit-message',
    '-t',
    '--template',
    '--author',
    '--date',
    '--cleanup',
    '--fixup',
    '--squash',
    '--trailer',
    '--pathspec-from-file',
  ]),
  push: new Set(['--repo', '--receive-pack', '--exec', '-o', '--push-option']),
};

const SHORT_FLAGS_WITH_VALUE: Record<string, string> = {
  commit: 'mFCct',
  push: 'o',
};

const SHELL_EXECUTABLES = new Set(['bash', 'sh', 'zsh', 'pwsh', 'powershell']);

const SHELL_SCRIPT_FLAGS = new Set(['-c', '-lc', '-command']);

const NO_VERIFY = '--no-verify';

const SHORTEST_NO_VERIFY_ABBREVIATION = '--no-veri';

const HOOKS_DISABLED_BY_ENV =
  /\b(?:LEFTHOOK\s*=\s*['"]?(?:0|false)\b|LEFTHOOK_EXCLUDE\s*=|HUSKY\s*=\s*['"]?0\b|SKIP_SIMPLE_GIT_HOOKS\s*=)/i;

const HOOKS_PATH_KEY = /^core\.hookspath(?:=|$)/i;

export function splitShellSegments(command: string): string[][] {
  const segments: string[][] = [];
  let tokens: string[] = [];
  let token = '';
  let hasToken = false;
  let quote: '"' | "'" | null = null;

  const endToken = () => {
    if (hasToken) tokens.push(token);
    token = '';
    hasToken = false;
  };

  const endSegment = () => {
    endToken();
    if (tokens.length > 0) segments.push(tokens);
    tokens = [];
  };

  for (let index = 0; index < command.length; index++) {
    const char = command[index];

    if (quote === "'") {
      if (char === "'") quote = null;
      else token += char;
      continue;
    }

    if (quote === '"') {
      const next = command[index + 1];
      if (char === '"') quote = null;
      else if (char === '\\' && (next === '"' || next === '\\')) token += command[++index];
      else token += char;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      hasToken = true;
    } else if (SEGMENT_SEPARATORS.has(char)) {
      endSegment();
    } else if (/\s/.test(char)) {
      endToken();
    } else {
      token += char;
      hasToken = true;
    }
  }

  endSegment();
  return segments;
}

function executableName(token: string) {
  return (
    token
      .split(/[\\/]/)
      .pop()
      ?.toLowerCase()
      .replace(/\.exe$/, '') ?? ''
  );
}

function isGitExecutable(token: string) {
  return executableName(token) === 'git';
}

function nestedShellScript(tokens: string[]) {
  const shellIndex = tokens.findIndex((token) => SHELL_EXECUTABLES.has(executableName(token)));
  if (shellIndex === -1) return null;

  const flagIndex = tokens.findIndex(
    (token, index) => index > shellIndex && SHELL_SCRIPT_FLAGS.has(token.toLowerCase()),
  );
  return flagIndex === -1 ? null : (tokens[flagIndex + 1] ?? null);
}

export function parseGitInvocations(command: string): GitInvocation[] {
  const invocations: GitInvocation[] = [];

  for (const tokens of splitShellSegments(command)) {
    const script = nestedShellScript(tokens);
    if (script) invocations.push(...parseGitInvocations(script));

    const gitIndex = tokens.findIndex(isGitExecutable);
    if (gitIndex === -1) continue;

    const configOverrides: string[] = [];
    let index = gitIndex + 1;

    while (index < tokens.length && tokens[index].startsWith('-')) {
      const option = tokens[index];
      if (option === '-c') configOverrides.push(tokens[index + 1] ?? '');
      index += GLOBAL_OPTIONS_WITH_VALUE.has(option) ? 2 : 1;
    }

    const subcommand = tokens[index];
    if (subcommand) {
      invocations.push({ subcommand, args: tokens.slice(index + 1), configOverrides });
    }
  }

  return invocations;
}

function shortFlagsUntilValue(cluster: string, flagsWithValue: string) {
  let flags = '';
  for (const flag of cluster.slice(1)) {
    flags += flag;
    if (flagsWithValue.includes(flag)) break;
  }
  return flags;
}

function optionTokens(subcommand: string, args: string[]) {
  const optionsWithValue = OPTIONS_WITH_VALUE[subcommand] ?? new Set<string>();
  const flagsWithValue = SHORT_FLAGS_WITH_VALUE[subcommand] ?? '';
  const options: string[] = [];

  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--') break;
    if (!arg.startsWith('-')) continue;

    if (optionsWithValue.has(arg)) {
      options.push(arg);
      index++;
      continue;
    }

    if (arg.startsWith('--')) {
      options.push(arg);
      continue;
    }

    const flags = shortFlagsUntilValue(arg, flagsWithValue);
    options.push(`-${flags}`);
    const valueIsNextArg =
      flags.length === arg.length - 1 && flagsWithValue.includes(flags.at(-1) ?? '');
    if (valueIsNextArg) index++;
  }

  return options;
}

function isNoVerify(option: string) {
  return option.length >= SHORTEST_NO_VERIFY_ABBREVIATION.length && NO_VERIFY.startsWith(option);
}

function changesHooksPath(args: string[]) {
  const keyIndex = args.findIndex((arg) => HOOKS_PATH_KEY.test(arg));
  if (keyIndex === -1) return false;
  if (args.some((arg) => arg === '--unset' || arg === '--unset-all' || arg === 'unset'))
    return true;
  return args.slice(keyIndex + 1).some((arg) => !arg.startsWith('-'));
}

function invocationBypass({ subcommand, args, configOverrides }: GitInvocation) {
  if (configOverrides.some((override) => HOOKS_PATH_KEY.test(override))) {
    return '`-c core.hooksPath`';
  }

  if (subcommand === 'config' && changesHooksPath(args)) {
    return 'alterar `core.hooksPath`';
  }

  if (!HOOKED_SUBCOMMANDS.has(subcommand)) return null;

  const options = optionTokens(subcommand, args);
  if (options.some(isNoVerify)) return '`--no-verify`';

  const skipsWithShortFlag =
    subcommand === 'commit' &&
    options.some((option) => /^-[^-]/.test(option) && option.includes('n'));
  if (skipsWithShortFlag) return '`-n` (`--no-verify`)';

  return null;
}

export function findHookBypass(command: string) {
  const invocations = parseGitInvocations(command);

  for (const invocation of invocations) {
    const bypass = invocationBypass(invocation);
    if (bypass) return bypass;
  }

  const runsHookedCommand = invocations.some(({ subcommand }) =>
    HOOKED_SUBCOMMANDS.has(subcommand),
  );
  if (runsHookedCommand && HOOKS_DISABLED_BY_ENV.test(command)) {
    return 'desligar o lefthook por variável de ambiente';
  }

  return null;
}

export function publishesChanges(command: string) {
  return parseGitInvocations(command).some(
    ({ subcommand }) => subcommand === 'commit' || subcommand === 'push',
  );
}
