import { describe, expect, it } from 'bun:test';

import { summarizeCheckOutput } from '../check-report';

const PARALLEL_OUTPUT = [
  'test         | bun test v1.4.2',
  'format:check | Checking formatting...',
  'format:check | ',
  'format:check | src/app/index.tsx (0ms)',
  'format:check | Exited with code 1',
  'lint         | Done in 794ms',
  'typecheck    | src/app/index.tsx(3,7): error TS2322: Type string is not assignable to type number.',
  'typecheck    | Exited with code 2',
  'test         |  461 pass',
  'test         | Done in 1.13s',
].join('\n');

describe('summarizeCheckOutput', () => {
  it('lista só os checks que falharam, com a saída de cada um', () => {
    const { failed, report } = summarizeCheckOutput(PARALLEL_OUTPUT);

    expect(failed).toEqual(['format:check', 'typecheck']);
    expect(report).toContain('## format:check\nChecking formatting...\nsrc/app/index.tsx (0ms)');
    expect(report).toContain('## typecheck\nsrc/app/index.tsx(3,7): error TS2322');
    expect(report).not.toContain('461 pass');
    expect(report).not.toContain('lint');
  });

  it('remove códigos de cor ANSI', () => {
    const { report } = summarizeCheckOutput(
      'lint | \u001b[31merro\u001b[0m\nlint | Exited with code 1',
    );

    expect(report).toBe('## lint\nerro');
  });

  it('corta saídas longas mantendo as últimas linhas', () => {
    const output = [
      ...Array.from({ length: 5 }, (_, index) => `typecheck | erro ${index}`),
      'typecheck | Exited with code 2',
    ].join('\n');

    expect(summarizeCheckOutput(output, 2).report).toBe(
      '## typecheck\n… 3 linhas omitidas\nerro 3\nerro 4',
    );
  });

  it('devolve o fim da saída bruta quando ela não vem no formato do runner paralelo', () => {
    const { failed, report } = summarizeCheckOutput('error: script "check" not found');

    expect(failed).toEqual(['check']);
    expect(report).toBe('error: script "check" not found');
  });
});
