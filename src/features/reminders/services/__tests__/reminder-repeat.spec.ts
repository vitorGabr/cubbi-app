import { describe, expect, it } from 'bun:test';

import {
  describeRepeatDays,
  formatNextRepeat,
  nextRepeatOccurrence,
  orderedWeekdays,
  toggleRepeatDay,
  weekdayLabel,
} from '@/features/reminders/services/reminder-repeat';

const mondayMorning = new Date(2026, 9, 26, 10, 0, 0, 0);

describe('orderedWeekdays', () => {
  it('começa a semana no domingo em português', () => {
    expect(orderedWeekdays('pt-BR')).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('começa a semana na segunda em espanhol', () => {
    expect(orderedWeekdays('es')).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});

describe('weekdayLabel', () => {
  it('usa a inicial do dia nas bolinhas e o nome completo na acessibilidade', () => {
    expect(weekdayLabel(1, 'narrow', 'pt-BR')).toBe('S');
    expect(weekdayLabel(3, 'wide', 'pt-BR')).toBe('Quarta-feira');
    expect(weekdayLabel(3, 'narrow', 'es')).toBe('M');
  });
});

describe('toggleRepeatDay', () => {
  it('marca um dia mantendo a semana em ordem', () => {
    expect(toggleRepeatDay([1, 5], 3)).toEqual([1, 3, 5]);
  });

  it('desmarca um dia já marcado', () => {
    expect(toggleRepeatDay([1, 3, 5], 3)).toEqual([1, 5]);
  });
});

describe('describeRepeatDays', () => {
  it('resume os padrões do relógio', () => {
    expect(describeRepeatDays([])).toBe('Uma vez');
    expect(describeRepeatDays([0, 1, 2, 3, 4, 5, 6])).toBe('Todos os dias');
    expect(describeRepeatDays([1, 2, 3, 4, 5])).toBe('Dias úteis');
    expect(describeRepeatDays([0, 6])).toBe('Fins de semana');
  });

  it('lista os dias abreviados na ordem da semana do idioma', () => {
    expect(describeRepeatDays([1, 3, 5], 'pt-BR')).toBe('Seg, Qua, Sex');
    expect(describeRepeatDays([0, 1], 'es')).toBe('Seg, Dom');
  });
});

describe('nextRepeatOccurrence', () => {
  it('usa hoje quando o dia está marcado e o horário ainda vem', () => {
    expect(nextRepeatOccurrence(mondayMorning, '18:00', [1])).toEqual(
      new Date(2026, 9, 26, 18, 0, 0, 0),
    );
  });

  it('pula para a próxima semana quando o horário de hoje já passou', () => {
    expect(nextRepeatOccurrence(mondayMorning, '09:00', [1])).toEqual(
      new Date(2026, 10, 2, 9, 0, 0, 0),
    );
  });

  it('escolhe o próximo dia marcado', () => {
    expect(nextRepeatOccurrence(mondayMorning, '09:00', [3, 5])).toEqual(
      new Date(2026, 9, 28, 9, 0, 0, 0),
    );
  });

  it('não tem próxima ocorrência sem dias marcados', () => {
    expect(nextRepeatOccurrence(mondayMorning, '09:00', [])).toBeUndefined();
  });
});

describe('formatNextRepeat', () => {
  it('mostra dia da semana, data e horário do próximo aviso', () => {
    expect(formatNextRepeat(new Date(2026, 9, 28, 9, 0, 0, 0), 'pt-BR')).toBe(
      'qua, 28 out · 09:00',
    );
  });
});
