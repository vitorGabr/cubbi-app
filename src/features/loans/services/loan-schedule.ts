import { addDays } from 'date-fns/addDays';
import { addMonths } from 'date-fns/addMonths';
import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { format } from 'date-fns/format';
import { isAfter } from 'date-fns/isAfter';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';
import { subDays } from 'date-fns/subDays';

import type { Loan } from '@/features/loans/types/loan.types';
import { applyReminderTime } from '@/features/reminders/services/reminder-presets';
import { sortedCopy } from '@/shared/lib/sorted-copy';

export type DuePreset = 'week' | 'month';

export type GroupedLoans = {
  overdue: Loan[];
  out: Loan[];
  returned: Loan[];
};

const DUE_ON_PATTERN = 'yyyy-MM-dd';

export function toDueOn(date: Date): string {
  return format(date, DUE_ON_PATTERN);
}

export function dueOnForPreset(preset: DuePreset, now: Date): string {
  return toDueOn(preset === 'week' ? addDays(now, 7) : addMonths(now, 1));
}

export function parseLoanDate(value: string | null): Date | null {
  if (value === null) {
    return null;
  }

  const date = parseISO(value);
  return isValid(date) ? date : null;
}

export function overdueDays(dueOn: string | null, now: Date): number {
  const due = parseLoanDate(dueOn);
  return due ? Math.max(0, differenceInCalendarDays(now, due)) : 0;
}

export function daysUntilDue(dueOn: string | null, now: Date): number | null {
  const due = parseLoanDate(dueOn);
  return due ? differenceInCalendarDays(due, now) : null;
}

export function loanReminderAt(dueOn: string | null, reminderTime: string): Date | null {
  const due = parseLoanDate(dueOn);
  return due ? applyReminderTime(subDays(due, 1), reminderTime) : null;
}

export function upcomingLoanReminderAt(
  dueOn: string | null,
  reminderTime: string,
  now: Date,
): Date | null {
  const reminderAt = loanReminderAt(dueOn, reminderTime);
  return reminderAt && isAfter(reminderAt, now) ? reminderAt : null;
}

function compareDueOn(left: Loan, right: Loan): number {
  if (left.dueOn === right.dueOn) {
    return left.createdAt.localeCompare(right.createdAt);
  }
  if (left.dueOn === null) {
    return 1;
  }
  if (right.dueOn === null) {
    return -1;
  }
  return left.dueOn.localeCompare(right.dueOn);
}

function compareReturnedAt(left: Loan, right: Loan): number {
  return (right.returnedAt ?? '').localeCompare(left.returnedAt ?? '');
}

export function groupLoans(loans: readonly Loan[]): GroupedLoans {
  return {
    overdue: sortedCopy(
      loans.filter((loan) => loan.status === 'overdue'),
      compareDueOn,
    ),
    out: sortedCopy(
      loans.filter((loan) => loan.status === 'out'),
      compareDueOn,
    ),
    returned: sortedCopy(
      loans.filter((loan) => loan.status === 'returned'),
      compareReturnedAt,
    ),
  };
}

export function activeLoans(loans: readonly Loan[]): Loan[] {
  return sortedCopy(
    loans.filter((loan) => loan.status !== 'returned'),
    compareDueOn,
  );
}
