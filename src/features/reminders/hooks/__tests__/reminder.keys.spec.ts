import { describe, expect, it } from 'bun:test';

import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';

describe('reminderKeys', () => {
  it('mantém a lista de um node sob o prefixo das listas', () => {
    expect(reminderKeys.list('node-1')).toEqual(['reminders', 'list', 'node-1']);
    expect(reminderKeys.list('node-1').slice(0, 2)).toEqual([...reminderKeys.lists()]);
  });

  it('separa as preferências das listas para uma invalidação não atingir a outra', () => {
    expect(reminderKeys.preferences()).toEqual(['reminders', 'preferences']);
    expect(reminderKeys.preferences()[1]).not.toBe(reminderKeys.lists()[1]);
  });

  it('não colide com a árvore dos nodes', () => {
    expect(reminderKeys.all[0]).toBe('reminders');
  });
});
