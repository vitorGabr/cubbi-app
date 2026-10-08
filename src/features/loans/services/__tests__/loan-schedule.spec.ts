import { describe, expect, it } from 'bun:test';

import {
  activeLoans,
  daysUntilDue,
  dueOnForPreset,
  groupLoans,
  loanReminderAt,
  overdueDays,
  toDueOn,
  upcomingLoanReminderAt,
} from '@/features/loans/services/loan-schedule';
import type { Loan, LoanStatus } from '@/features/loans/types/loan.types';

const now = new Date(2026, 9, 8, 14, 0, 0, 0);

function loan(
  id: string,
  status: LoanStatus,
  dueOn: string | null,
  extra: Partial<Loan> = {},
): Loan {
  return {
    id,
    node: { id: `node-${id}`, title: id, metadata: {}, path: [] },
    borrower: { userId: null, name: 'Marina', image: null },
    lentBy: { userId: 'u-1', name: 'Ana', image: null },
    dueOn,
    returnedAt: null,
    status,
    createdAt: `2026-09-0${id.length}T10:00:00.000Z`,
    ...extra,
  };
}

describe('toDueOn', () => {
  it('formata o dia local como YYYY-MM-DD', () => {
    expect(toDueOn(new Date(2026, 9, 5, 23, 59))).toBe('2026-10-05');
  });
});

describe('dueOnForPreset', () => {
  it('soma uma semana ou um mês a partir de hoje', () => {
    expect(dueOnForPreset('week', now)).toBe('2026-10-15');
    expect(dueOnForPreset('month', now)).toBe('2026-11-08');
  });
});

describe('overdueDays', () => {
  it('conta os dias corridos desde o combinado', () => {
    expect(overdueDays('2026-10-04', now)).toBe(4);
  });

  it('é zero no dia do vencimento, antes dele e sem data', () => {
    expect(overdueDays('2026-10-08', now)).toBe(0);
    expect(overdueDays('2026-10-12', now)).toBe(0);
    expect(overdueDays(null, now)).toBe(0);
  });
});

describe('daysUntilDue', () => {
  it('conta os dias até a devolução e fica negativo depois dela', () => {
    expect(daysUntilDue('2026-10-12', now)).toBe(4);
    expect(daysUntilDue('2026-10-08', now)).toBe(0);
    expect(daysUntilDue('2026-10-06', now)).toBe(-2);
  });

  it('devolve null sem data', () => {
    expect(daysUntilDue(null, now)).toBeNull();
  });
});

describe('loanReminderAt', () => {
  it('agenda um dia antes da devolução no horário preferido', () => {
    const result = loanReminderAt('2026-10-15', '09:00');

    expect(result?.getFullYear()).toBe(2026);
    expect(result?.getMonth()).toBe(9);
    expect(result?.getDate()).toBe(14);
    expect(result?.getHours()).toBe(9);
    expect(result?.getMinutes()).toBe(0);
  });

  it('devolve null sem data', () => {
    expect(loanReminderAt(null, '09:00')).toBeNull();
  });
});

describe('upcomingLoanReminderAt', () => {
  it('só oferece o lembrete quando o horário ainda não passou', () => {
    expect(upcomingLoanReminderAt('2026-10-15', '09:00', now)).not.toBeNull();
    expect(upcomingLoanReminderAt('2026-10-09', '09:00', now)).toBeNull();
    expect(upcomingLoanReminderAt(null, '09:00', now)).toBeNull();
  });
});

describe('groupLoans', () => {
  const loans = [
    loan('c', 'out', '2026-10-20'),
    loan('b', 'out', '2026-10-15'),
    loan('d', 'out', null),
    loan('e', 'overdue', '2026-10-04'),
    loan('f', 'returned', '2026-09-28', { returnedAt: '2026-09-28T12:00:00.000Z' }),
    loan('g', 'returned', '2026-09-20', { returnedAt: '2026-09-30T12:00:00.000Z' }),
  ];

  it('separa atrasados, fora de casa e devolvidos', () => {
    const grouped = groupLoans(loans);

    expect(grouped.overdue.map((item) => item.id)).toEqual(['e']);
    expect(grouped.out.map((item) => item.id)).toEqual(['b', 'c', 'd']);
    expect(grouped.returned.map((item) => item.id)).toEqual(['g', 'f']);
  });

  it('lista os ativos com atrasados antes e sem data por último', () => {
    expect(activeLoans(loans).map((item) => item.id)).toEqual(['e', 'b', 'c', 'd']);
  });
});
