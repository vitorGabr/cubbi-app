export type CheckSummary = {
  failed: string[];
  report: string;
};

const PREFIXED_LINE = /^(\S+)\s*\| ?(.*)$/;
const EXIT_LINE = /^Exited with code \d+/;

function lastLines(lines: string[], limit: number) {
  const tail = lines.slice(-limit);
  const omitted = lines.length - tail.length;
  return omitted > 0 ? [`… ${omitted} linhas omitidas`, ...tail] : tail;
}

export function summarizeCheckOutput(output: string, linesPerCheck = 60): CheckSummary {
  const lines = Bun.stripANSI(output).split(/\r?\n/);
  const linesByCheck = new Map<string, string[]>();
  const failed: string[] = [];

  for (const line of lines) {
    const match = PREFIXED_LINE.exec(line);
    if (!match) continue;

    const [, check, text] = match;
    if (EXIT_LINE.test(text)) {
      failed.push(check);
      continue;
    }

    const checkLines = linesByCheck.get(check) ?? [];
    checkLines.push(text);
    linesByCheck.set(check, checkLines);
  }

  if (failed.length === 0) {
    return { failed: ['check'], report: lastLines(lines, linesPerCheck).join('\n').trim() };
  }

  const report = failed
    .map((check) => {
      const checkLines = (linesByCheck.get(check) ?? []).filter((line) => line.trim() !== '');
      return [`## ${check}`, ...lastLines(checkLines, linesPerCheck)].join('\n');
    })
    .join('\n\n');

  return { failed, report };
}
