import { describe, expect, it } from 'bun:test';

import {
  attentionCount,
  daysBetween,
  groupDeadlines,
  hasInsights,
  valueShare,
} from '@/features/insights/services/insights-sections';
import type { Deadline, InventoryInsights } from '@/features/insights/types/insights.types';
import type { NodeListItem } from '@/features/nodes/types/node.types';

const node: NodeListItem = {
  id: 'remedio',
  parentId: 'casa',
  title: 'Dipirona',
  description: null,
  metadata: {},
  childrenCount: 0,
  sortKey: 'a',
  archivedAt: null,
  createdAt: '2026-08-10T12:00:00.000Z',
  updatedAt: '2026-08-10T12:00:00.000Z',
  thumbnailUrl: null,
  ancestors: [{ id: 'casa', title: 'Casa' }],
};

const expired: Deadline = { node, kind: 'expiry', date: '2026-09-01' };
const dueToday: Deadline = { node, kind: 'expiry', date: '2026-09-22' };
const warranty: Deadline = { node, kind: 'warranty', date: '2026-11-01' };

const empty: InventoryInsights = {
  today: '2026-09-22',
  value: { totalCents: 0, pricedItems: 0, environments: [] },
  deadlines: [],
  outOfStock: [],
  damaged: [],
};

describe('groupDeadlines', () => {
  it('separa o que já venceu do que vence a partir de hoje', () => {
    const groups = groupDeadlines([expired, dueToday, warranty], '2026-09-22');

    expect(groups.overdue).toEqual([expired]);
    expect(groups.upcoming).toEqual([dueToday, warranty]);
  });
});

describe('daysBetween', () => {
  it('conta dias de calendário nos dois sentidos', () => {
    expect(daysBetween('2026-09-22', '2026-10-01')).toBe(9);
    expect(daysBetween('2026-09-22', '2026-09-01')).toBe(-21);
    expect(daysBetween('2026-09-22', '2026-09-22')).toBe(0);
  });
});

describe('valueShare', () => {
  it('mede a fatia do ambiente no patrimônio', () => {
    expect(valueShare({ environment: node, totalCents: 2_500, pricedItems: 1 }, 10_000)).toBe(0.25);
  });

  it('não divide por zero', () => {
    expect(valueShare({ environment: node, totalCents: 0, pricedItems: 0 }, 0)).toBe(0);
  });
});

describe('hasInsights', () => {
  it('fica vazio sem nenhum detalhe cadastrado', () => {
    expect(hasInsights(empty)).toBe(false);
    expect(attentionCount(empty)).toBe(0);
  });

  it('conta o que pede atenção', () => {
    const insights = { ...empty, deadlines: [expired], damaged: [node] };

    expect(hasInsights(insights)).toBe(true);
    expect(attentionCount(insights)).toBe(2);
  });
});
