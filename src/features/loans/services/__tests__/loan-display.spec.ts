import { describe, expect, it } from 'bun:test';

import {
  borrowedPillLabel,
  borrowedRowSubtitle,
  formatLoanDate,
  lendMessage,
  lentRowSubtitle,
  overdueBadgeLabel,
} from '@/features/loans/services/loan-display';
import type { Loan } from '@/features/loans/types/loan.types';

const now = new Date(2026, 9, 8, 14, 0, 0, 0);

function loan(dueOn: string | null): Loan {
  return {
    id: 'loan-1',
    node: { id: 'node-1', title: 'Livro: Sapiens', metadata: {}, path: [] },
    borrower: { userId: null, name: 'Marina Costa', image: null },
    lentBy: { userId: 'u-1', name: 'Ana Souza', image: null },
    dueOn,
    returnedAt: null,
    status: 'out',
    createdAt: '2026-10-01T10:00:00.000Z',
  };
}

describe('formatLoanDate', () => {
  it('escreve o dia e o mês abreviado', () => {
    expect(formatLoanDate('2026-10-15')).toBe('15 out.');
  });

  it('devolve vazio sem data', () => {
    expect(formatLoanDate(null)).toBe('');
  });
});

describe('overdueBadgeLabel', () => {
  it('concorda no singular e no plural', () => {
    expect(overdueBadgeLabel(1)).toBe('1 DIA ATRASADO');
    expect(overdueBadgeLabel(4)).toBe('4 DIAS ATRASADO');
  });
});

describe('lentRowSubtitle', () => {
  it('mostra a data combinada', () => {
    expect(lentRowSubtitle(loan('2026-10-15'), now)).toBe('Emprestado a Marina · volta 15 out.');
  });

  it('mostra o atraso quando passou do combinado', () => {
    expect(lentRowSubtitle(loan('2026-10-04'), now)).toBe('Emprestado a Marina · 4 dias de atraso');
  });

  it('omite a data quando não há prazo', () => {
    expect(lentRowSubtitle(loan(null), now)).toBe('Emprestado a Marina');
  });
});

describe('borrowedRowSubtitle', () => {
  it('pede a devolução até a data ou avisa que não há prazo', () => {
    expect(borrowedRowSubtitle(loan('2026-10-12'))).toBe('Devolver até 12 out.');
    expect(borrowedRowSubtitle(loan(null))).toBe('Sem data para devolver');
  });
});

describe('borrowedPillLabel', () => {
  it('conta os dias até a devolução', () => {
    expect(borrowedPillLabel(loan('2026-10-12'), now)).toBe('4 dias');
    expect(borrowedPillLabel(loan('2026-10-09'), now)).toBe('1 dia');
  });

  it('marca hoje, atraso e ausência de prazo', () => {
    expect(borrowedPillLabel(loan('2026-10-08'), now)).toBe('Hoje');
    expect(borrowedPillLabel(loan('2026-10-06'), now)).toBe('2 dias de atraso');
    expect(borrowedPillLabel(loan(null), now)).toBeNull();
  });
});

describe('lendMessage', () => {
  it('inclui o item, o primeiro nome e a data combinada', () => {
    expect(lendMessage('Marina Costa', 'Livro: Sapiens', '2026-10-15')).toBe(
      'Oi, Marina! Estou te emprestando: Livro: Sapiens. Combinado de devolver até 15 out.\nBaixe o Cubbi: https://cubbi.site?ref=loan',
    );
  });

  it('muda o texto quando não há data', () => {
    expect(lendMessage('Marina', 'Furadeira', null)).toBe(
      'Oi, Marina! Estou te emprestando: Furadeira. Me avise quando for devolver.\nBaixe o Cubbi: https://cubbi.site?ref=loan',
    );
  });
});
