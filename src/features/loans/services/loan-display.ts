import { format } from 'date-fns/format';

import { itemIconOf } from '@/features/nodes/services/item-icon';
import { parseLoanDate, overdueDays, daysUntilDue } from '@/features/loans/services/loan-schedule';
import type { Loan } from '@/features/loans/types/loan.types';
import { firstNameOf } from '@/features/sharing/services/share-participants';
import type { Icon3DName } from '@/shared/components/ui/icon-3d';
import { dateFnsLocale } from '@/shared/i18n/intl';
import { getLocale } from '@/shared/i18n/locale-preference';
import { cubbiDownloadUrl } from '@/shared/config/app-links';
import { t } from '@/shared/i18n/translate';

export function loanIconOf(loan: Pick<Loan, 'node'>): Icon3DName {
  return itemIconOf(loan.node);
}

export function formatLoanDate(value: string | null): string {
  const date = parseLoanDate(value);
  return date ? format(date, t('loans:date.pattern'), { locale: dateFnsLocale(getLocale()) }) : '';
}

export function formatReminderMoment(date: Date): string {
  const pattern =
    date.getMinutes() === 0 ? t('loans:lend.remindPattern') : t('loans:lend.remindPatternMinutes');
  return format(date, pattern, { locale: dateFnsLocale(getLocale()) });
}

export function borrowerFirstName(loan: Pick<Loan, 'borrower'>): string {
  return firstNameOf(loan.borrower.name);
}

export function lenderFirstName(loan: Pick<Loan, 'lentBy'>): string {
  return firstNameOf(loan.lentBy.name);
}

export function overdueBadgeLabel(count: number): string {
  return t('loans:list.overdueBadge', { count });
}

export function lateLabel(count: number): string {
  return t('loans:share.late', { count });
}

export function lentRowSubtitle(loan: Loan, now: Date): string {
  const name = borrowerFirstName(loan);
  const late = overdueDays(loan.dueOn, now);

  if (late > 0) {
    return t('loans:share.lentToLate', { name, late: lateLabel(late) });
  }
  if (loan.dueOn) {
    return t('loans:share.lentTo', { name, date: formatLoanDate(loan.dueOn) });
  }
  return t('loans:share.lentToOpen', { name });
}

export function borrowedRowSubtitle(loan: Loan): string {
  return loan.dueOn
    ? t('loans:share.returnBy', { date: formatLoanDate(loan.dueOn) })
    : t('loans:share.returnOpen');
}

export function borrowedPillLabel(loan: Loan, now: Date): string | null {
  const late = overdueDays(loan.dueOn, now);

  if (late > 0) {
    return lateLabel(late);
  }

  const days = daysUntilDue(loan.dueOn, now);

  if (days === null) {
    return null;
  }

  return days === 0 ? t('loans:share.dueToday') : t('loans:share.dueIn', { count: days });
}

export function lendMessage(borrowerName: string, itemTitle: string, dueOn: string | null): string {
  const name = firstNameOf(borrowerName);

  const body = dueOn
    ? t('loans:messages.lend', { name, item: itemTitle, date: formatLoanDate(dueOn) })
    : t('loans:messages.lendOpen', { name, item: itemTitle });

  return withDownloadLine(body);
}

export function remindMessage(loan: Loan): string {
  return withDownloadLine(
    t('loans:messages.remind', {
      name: borrowerFirstName(loan),
      item: loan.node.title,
      date: formatLoanDate(loan.dueOn),
    }),
  );
}

function withDownloadLine(message: string): string {
  return `${message}\n${t('common:downloadApp', { url: cubbiDownloadUrl('loan') })}`;
}

export function loanPathLabel(path: readonly { title: string }[]): string {
  return path.map((step) => step.title).join(' · ');
}
