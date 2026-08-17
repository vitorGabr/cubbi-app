import { describe, expect, it } from 'bun:test';

import {
  formatCompactDate,
  formatCompactDateTime,
  formatDate,
  formatRelativeDate,
} from '@/shared/lib/date';

describe('formatação de datas', () => {
  it('formata uma data completa em português', () => {
    expect(formatDate('2026-07-12T12:00:00.000Z')).toBe('12 de jul. de 2026');
  });

  it('remove conectivos e ponto do mês para acompanhar os cartões do aplicativo', () => {
    expect(formatCompactDate('2026-07-12T12:00:00.000Z')).toBe('12 jul 2026');
  });

  it('acrescenta o horário quando ele importa, como nos lembretes', () => {
    const local = new Date(2026, 6, 12, 9, 0, 0);

    expect(formatCompactDateTime(local.toISOString())).toBe('12 jul 2026, às 09:00');
  });

  it('calcula distâncias passadas e futuras em português', () => {
    const now = new Date('2026-07-12T12:00:00.000Z');

    expect(formatRelativeDate('2026-07-10T12:00:00.000Z', now)).toBe('há 2 dias');
    expect(formatRelativeDate('2026-07-14T12:00:00.000Z', now)).toBe('em 2 dias');
  });

  it('mantém o texto imediato dentro do mesmo minuto', () => {
    const now = new Date('2026-07-12T12:00:45.000Z');

    expect(formatRelativeDate('2026-07-12T12:00:10.000Z', now)).toBe('agora mesmo');
  });

  it('devolve texto vazio para entradas inválidas', () => {
    expect(formatDate('data-inválida')).toBe('');
    expect(formatCompactDate('data-inválida')).toBe('');
    expect(formatRelativeDate('data-inválida')).toBe('');
  });
});
