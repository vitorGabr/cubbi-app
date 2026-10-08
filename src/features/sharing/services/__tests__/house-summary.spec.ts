import { describe, expect, it } from 'bun:test';

import type { Loan, LoanList } from '@/features/loans/types/loan.types';
import { houseLoanSummary, latestOpenRequest } from '@/features/sharing/services/house-summary';
import { locationLabel, parentIdOf } from '@/features/sharing/services/location-label';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';

function loan(id: string, houseId: string, status: Loan['status']): Loan {
  return {
    id,
    node: { id: `node-${id}`, title: id, metadata: {}, path: [{ id: houseId, title: 'Casa' }] },
    borrower: { userId: null, name: 'Pedro', image: null },
    lentBy: { userId: 'u-1', name: 'Ana', image: null },
    dueOn: null,
    returnedAt: status === 'returned' ? '2026-10-01T00:00:00.000Z' : null,
    status,
    createdAt: '2026-10-01T00:00:00.000Z',
  };
}

describe('houseLoanSummary', () => {
  it('counts active and overdue loans of items inside the house', () => {
    const loans: LoanList = {
      lent: [
        loan('a', 'house-1', 'out'),
        loan('b', 'house-1', 'overdue'),
        loan('c', 'house-1', 'returned'),
        loan('d', 'house-2', 'out'),
      ],
      borrowed: [],
    };

    expect(houseLoanSummary(loans, 'house-1')).toEqual({ out: 2, overdue: 1 });
  });

  it('is empty before the loans are loaded', () => {
    expect(houseLoanSummary(undefined, 'house-1')).toEqual({ out: 0, overdue: 0 });
  });
});

describe('latestOpenRequest', () => {
  it('returns the newest open request', () => {
    const base = {
      askedBy: { userId: 'u-1', name: 'João', email: 'j@example.com', image: null },
      suggestion: null,
      found: null,
      resolvedBy: null,
      resolvedAt: null,
      repliesCount: 0,
      replies: [],
    };
    const requests: ShareRequest[] = [
      { ...base, id: 'old', question: 'a', status: 'open', createdAt: '2026-10-01T00:00:00.000Z' },
      { ...base, id: 'new', question: 'b', status: 'open', createdAt: '2026-10-05T00:00:00.000Z' },
      {
        ...base,
        id: 'done',
        question: 'c',
        status: 'found',
        createdAt: '2026-10-07T00:00:00.000Z',
      },
    ];

    expect(latestOpenRequest(requests)?.id).toBe('new');
    expect(latestOpenRequest([])).toBeNull();
  });
});

describe('locationLabel', () => {
  const path = [
    { id: 'house', title: 'Casa' },
    { id: 'room', title: 'Escritório' },
    { id: 'drawer', title: 'Gaveta da mesa' },
  ];

  it('hides the house and joins the rest', () => {
    expect(locationLabel(path, 'house')).toBe('Escritório · Gaveta da mesa');
  });

  it('keeps a single-step path', () => {
    expect(locationLabel([{ id: 'house', title: 'Casa' }], 'house')).toBe('Casa');
  });

  it('finds the parent of the node', () => {
    expect(parentIdOf(path)).toBe('drawer');
    expect(parentIdOf([])).toBeUndefined();
  });
});
