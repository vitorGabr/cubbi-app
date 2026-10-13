export async function readHookInput<T>(): Promise<T> {
  return JSON.parse(await new Response(Bun.stdin.stream()).text()) as T;
}

export function writeHookOutput(output: object) {
  console.log(JSON.stringify(output));
}

export async function runGit(cwd: string, args: string[], input?: string) {
  const subprocess = Bun.spawn(['git', ...args], {
    cwd,
    stdin: input === undefined ? 'ignore' : new TextEncoder().encode(input),
    stdout: 'pipe',
    stderr: 'ignore',
  });
  const [stdout, exitCode] = await Promise.all([
    new Response(subprocess.stdout).text(),
    subprocess.exited,
  ]);
  return exitCode === 0 ? stdout : null;
}
