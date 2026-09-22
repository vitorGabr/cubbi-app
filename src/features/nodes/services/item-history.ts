import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { parseISO } from 'date-fns/parseISO';

import type { NodeMove } from '@/features/nodes/types/node.types';
import { t } from '@/shared/i18n/translate';
import { formatCompactDate, formatShortRelativeDate } from '@/shared/lib/date';

export type HistoryEntry = {
  key: string;
  title: string;
  date: string;
};

export function buildHistoryEntries(
  history: NodeMove[],
  createdAt: string,
  currentParentTitle: string | null,
): HistoryEntry[] {
  const moves = history.map((move) => ({
    key: move.id,
    title: t('nodes:itemDetails.movedTo', {
      title: move.toParent?.title ?? t('nodes:itemDetails.outsideEnvironment'),
    }),
    date: historyDate(move.movedAt),
  }));

  const oldest = history.at(-1);
  const origin = oldest ? (oldest.fromParent?.title ?? null) : currentParentTitle;

  return [
    ...moves,
    {
      key: 'created',
      title: t('nodes:itemDetails.createdIn', {
        title: origin ?? t('nodes:itemDetails.outsideEnvironment'),
      }),
      date: historyDate(createdAt),
    },
  ];
}

function historyDate(value: string): string {
  const days = differenceInCalendarDays(new Date(), parseISO(value));
  return days <= 1 ? formatShortRelativeDate(value) : formatCompactDate(value);
}
