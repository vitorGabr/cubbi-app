import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { parseISO } from 'date-fns/parseISO';

import type {
  Deadline,
  EnvironmentValue,
  InventoryInsights,
} from '@/features/insights/types/insights.types';
import { t } from '@/shared/i18n/translate';

export function daysBetween(fromIsoDate: string, toIsoDate: string): number {
  return differenceInCalendarDays(parseISO(toIsoDate), parseISO(fromIsoDate));
}

export function deadlineLabel(deadline: Deadline, today: string): string {
  const days = daysBetween(today, deadline.date);

  if (days === 0) {
    return t(`insights:deadlines.${deadline.kind}.today`);
  }

  return days < 0
    ? t(`insights:deadlines.${deadline.kind}.past`, { count: -days })
    : t(`insights:deadlines.${deadline.kind}.future`, { count: days });
}

export type DeadlineGroups = {
  overdue: Deadline[];
  upcoming: Deadline[];
};

export function groupDeadlines(deadlines: readonly Deadline[], today: string): DeadlineGroups {
  return {
    overdue: deadlines.filter((deadline) => deadline.date < today),
    upcoming: deadlines.filter((deadline) => deadline.date >= today),
  };
}

export function valueShare(entry: EnvironmentValue, totalCents: number): number {
  return totalCents > 0 ? Math.min(1, Math.max(0, entry.totalCents / totalCents)) : 0;
}

export function hasInsights(insights: InventoryInsights): boolean {
  return (
    insights.value.pricedItems > 0 ||
    insights.deadlines.length > 0 ||
    insights.outOfStock.length > 0 ||
    insights.damaged.length > 0
  );
}

export function attentionCount(insights: InventoryInsights): number {
  return insights.deadlines.length + insights.outOfStock.length + insights.damaged.length;
}
