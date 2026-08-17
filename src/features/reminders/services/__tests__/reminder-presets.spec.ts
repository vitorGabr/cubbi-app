import { describe, expect, it } from 'bun:test';

import {
  applyReminderTime,
  buildReminderPresets,
  parseReminderTime,
} from '@/features/reminders/services/reminder-presets';

/** Sexta-feira, 15 de agosto de 2025, 10:30 no fuso local do runner. */
const friday = new Date(2025, 7, 15, 10, 30, 0, 0);

describe('parseReminderTime', () => {
  it('lê horas e minutos de um horário no formato HH:mm', () => {
    expect(parseReminderTime('18:45')).toEqual({ hours: 18, minutes: 45 });
  });

  it('cai no horário padrão quando o valor não é um HH:mm válido', () => {
    expect(parseReminderTime('25:00')).toEqual({ hours: 9, minutes: 0 });
    expect(parseReminderTime('')).toEqual({ hours: 9, minutes: 0 });
  });
});

describe('applyReminderTime', () => {
  it('mantém o dia e troca só o horário, zerando segundos', () => {
    const result = applyReminderTime(friday, '07:05');

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(7);
    expect(result.getDate()).toBe(15);
    expect(result.getHours()).toBe(7);
    expect(result.getMinutes()).toBe(5);
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });
});

describe('buildReminderPresets', () => {
  it('usa o horário das preferências nos três atalhos', () => {
    const presets = buildReminderPresets(friday, '18:00');

    for (const preset of presets) {
      expect(preset.date.getHours()).toBe(18);
      expect(preset.date.getMinutes()).toBe(0);
    }
  });

  it('deixa "Hoje" indisponível quando o horário preferido já passou', () => {
    const presets = buildReminderPresets(friday, '08:00');
    const today = presets.find((preset) => preset.id === 'today');

    expect(today?.disabled).toBe(true);
    expect(today?.hint).toBe('08:00');
  });

  it('mantém "Hoje" disponível enquanto o horário preferido ainda vem', () => {
    const presets = buildReminderPresets(friday, '18:00');

    expect(presets.find((preset) => preset.id === 'today')?.disabled).toBe(false);
  });

  it('agenda "Amanhã" no dia seguinte e mostra o dia da semana', () => {
    const tomorrow = buildReminderPresets(friday, '09:00').find(
      (preset) => preset.id === 'tomorrow',
    );

    expect(tomorrow?.date.getDate()).toBe(16);
    expect(tomorrow?.hint).toBe('sab, 09:00');
  });

  it('joga "Próxima semana" para a segunda-feira seguinte', () => {
    const nextWeek = buildReminderPresets(friday, '09:00').find(
      (preset) => preset.id === 'nextWeek',
    );

    expect(nextWeek?.date.getDate()).toBe(18);
    expect(nextWeek?.hint).toBe('seg, 18 ago');
  });

  it('pula a semana inteira quando hoje já é segunda-feira', () => {
    const monday = new Date(2025, 7, 18, 10, 30, 0, 0);
    const nextWeek = buildReminderPresets(monday, '09:00').find(
      (preset) => preset.id === 'nextWeek',
    );

    expect(nextWeek?.date.getDate()).toBe(25);
  });
});
