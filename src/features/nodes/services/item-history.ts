import type { NodeMove } from '@/features/nodes/types/node.types';
import { formatCompactDate, formatShortRelativeDate } from '@/shared/lib/date';

export type HistoryEntry = {
  key: string;
  title: string;
  date: string;
};

const TOP_LEVEL_LABEL = 'fora de um ambiente';

/** Entradas da linha do tempo: mudanças (mais recente primeiro) e, por último, o cadastro. */
export function buildHistoryEntries(
  history: NodeMove[],
  createdAt: string,
  currentParentTitle: string | null,
): HistoryEntry[] {
  const moves = history.map((move) => ({
    key: move.id,
    title: `Movido para ${move.toParent?.title ?? TOP_LEVEL_LABEL}`,
    date: historyDate(move.movedAt),
  }));
  // O ambiente de origem é o `fromParent` da mudança mais antiga; sem mudanças, é o atual.
  const oldest = history.at(-1);
  const origin = oldest ? (oldest.fromParent?.title ?? null) : currentParentTitle;

  return [
    ...moves,
    {
      key: 'created',
      title: `Cadastrado em ${origin ?? TOP_LEVEL_LABEL}`,
      date: historyDate(createdAt),
    },
  ];
}

function historyDate(value: string): string {
  const relative = formatShortRelativeDate(value);
  return relative === 'Hoje' || relative === 'Ontem' ? relative : formatCompactDate(value);
}
