import { describe, expect, it } from 'bun:test';

import { formatCompactDate } from '@/shared/lib/date';

describe('formatação compacta de data', () => {
  it('remove conectivos e ponto do mês para acompanhar os cartões do aplicativo', () => {
    expect(formatCompactDate('2026-07-12T12:00:00.000Z')).toBe('12 jul 2026');
  });

  it('devolve texto vazio para uma data inválida', () => {
    expect(formatCompactDate('data-inválida')).toBe('');
  });
});
