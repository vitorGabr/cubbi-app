import { describe, expect, it } from 'bun:test';

import { formatReminderDue } from '@/features/reminders/services/reminder-due';

const now = new Date(2026, 8, 10, 14, 0, 0, 0);

function iso(year: number, month: number, day: number, hours = 9): string {
  return new Date(year, month, day, hours, 30, 0, 0).toISOString();
}

describe('formatReminderDue', () => {
  it('marca como urgente o que vence hoje, mostrando o horário', () => {
    expect(formatReminderDue(iso(2026, 8, 10, 18), now)).toEqual({
      label: 'Hoje, 18:30',
      urgent: true,
    });
  });

  it('marca como atrasado o que já passou do dia', () => {
    expect(formatReminderDue(iso(2026, 8, 9), now)).toEqual({ label: 'Atrasado', urgent: true });
  });

  it('usa amanhã e contagem de dias dentro da semana', () => {
    expect(formatReminderDue(iso(2026, 8, 11), now).label).toBe('Amanhã, 09:30');
    expect(formatReminderDue(iso(2026, 8, 14), now).label).toBe('Em 4 dias');
  });

  it('cai na data curta a partir de uma semana', () => {
    expect(formatReminderDue(iso(2026, 9, 2), now).label).toBe('02 out');
  });

  it('devolve vazio para datas inválidas', () => {
    expect(formatReminderDue('nope', now)).toEqual({ label: '', urgent: false });
  });
});
