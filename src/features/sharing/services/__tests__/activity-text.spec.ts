import { describe, expect, it } from 'bun:test';

import { activityPerson, activityText } from '@/features/sharing/services/activity-text';
import type { ShareActivity } from '@/features/sharing/types/share-request.types';

const joao = { userId: 'u-1', name: 'João Souza', email: 'joao@example.com', image: null };

function activity(overrides: Partial<ShareActivity>): ShareActivity {
  return {
    kind: 'moved',
    actor: joao,
    node: { id: 'n-1', title: 'Furadeira Bosch', metadata: {} },
    place: { id: 'p-1', title: 'Garagem' },
    borrowerName: null,
    at: '2026-10-08T10:00:00.000Z',
    ...overrides,
  };
}

describe('activityText', () => {
  it('splits a move around the item title', () => {
    expect(activityText(activity({}))).toEqual({
      before: 'João moveu ',
      subject: 'Furadeira Bosch',
      after: ' para Garagem',
    });
  });

  it('drops the destination when the place is unknown', () => {
    expect(activityText(activity({ place: null }))).toEqual({
      before: 'João moveu ',
      subject: 'Furadeira Bosch',
      after: '',
    });
  });

  it('describes a creation in a room', () => {
    const created = activityText(
      activity({ kind: 'created', place: { id: 'p-2', title: 'Quarto' } }),
    );

    expect(created.before).toBe('João adicionou ');
    expect(created.after).toBe(' em Quarto');
  });

  it('uses the borrower as the subject of a loan', () => {
    const lent = activity({ kind: 'lent', borrowerName: 'Pedro Lima', place: null });

    expect(activityText(lent).before).toBe('Pedro pegou emprestado ');
    expect(activityPerson(lent)).toEqual({ name: 'Pedro Lima', imageUri: null });
  });
});
