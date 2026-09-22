import type { RevenueCatPackage } from '@/features/subscriptions/services/revenuecat';
import { intlLocale } from '@/shared/i18n/intl';
import { getLocale } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';

export type PaywallPlan = {
  packageIdentifier: string;
  period: 'annual' | 'monthly';
  title: string;

  subtitle: string;

  monthlyPriceString: string;

  badge: string | null;
  freeTrialDays: number | null;
};

export function getPaywallPlans(packages: RevenueCatPackage[]): PaywallPlan[] {
  const annual = packages.find((item) => item.period === 'annual');
  const monthly = packages.find((item) => item.period === 'monthly');
  const plans: PaywallPlan[] = [];

  if (annual !== undefined) {
    plans.push({
      packageIdentifier: annual.identifier,
      period: 'annual',
      title: t('subscriptions:plans.annual'),
      subtitle: formatPlanSubtitle(annual, 'annual'),
      monthlyPriceString: annual.pricePerMonthString ?? formatMoney(annual.price / 12, annual),
      badge: formatSavingsBadge(annual, monthly),
      freeTrialDays: annual.freeTrialDays,
    });
  }

  if (monthly !== undefined) {
    plans.push({
      packageIdentifier: monthly.identifier,
      period: 'monthly',
      title: t('subscriptions:plans.monthly'),
      subtitle: formatPlanSubtitle(monthly, 'monthly'),
      monthlyPriceString: monthly.priceString,
      badge: null,
      freeTrialDays: monthly.freeTrialDays,
    });
  }

  return plans;
}

export function getPaywallCtaLabel(plan: PaywallPlan): string {
  if (plan.freeTrialDays) {
    return t('subscriptions:plans.ctaTrial', { trial: formatTrialDays(plan.freeTrialDays) });
  }

  return t('subscriptions:plans.ctaPrice', { price: plan.monthlyPriceString });
}

export function getPaywallFootnote(plan: PaywallPlan): string {
  return plan.freeTrialDays
    ? t('subscriptions:plans.footnoteTrial')
    : t('subscriptions:plans.footnote');
}

function formatTrialDays(days: number): string {
  return t('subscriptions:plans.trialDays', { count: days });
}

function formatPlanSubtitle(item: RevenueCatPackage, period: PaywallPlan['period']): string {
  const suffix =
    period === 'monthly'
      ? t('subscriptions:plans.perMonthSuffix')
      : t('subscriptions:plans.perYearSuffix');
  const cycle = `${item.priceString}${suffix}`;

  if (item.freeTrialDays) {
    return t('subscriptions:plans.subtitleTrial', {
      trial: formatTrialDays(item.freeTrialDays),
      cycle,
    });
  }

  return period === 'monthly'
    ? t('subscriptions:plans.subtitleMonthly')
    : t('subscriptions:plans.subtitleAnnual', { cycle });
}

function formatSavingsBadge(
  annual: RevenueCatPackage,
  monthly: RevenueCatPackage | undefined,
): string | null {
  if (monthly === undefined || monthly.price <= 0 || annual.currencyCode !== monthly.currencyCode) {
    return null;
  }

  const percent = Math.floor((1 - annual.price / (monthly.price * 12)) * 100);

  return percent >= 5 ? t('subscriptions:plans.savings', { percent }) : null;
}

function formatMoney(value: number, item: RevenueCatPackage): string {
  try {
    return new Intl.NumberFormat(intlLocale(getLocale()), {
      style: 'currency',
      currency: item.currencyCode,
    })
      .format(value)
      .replace(/[  ]/g, ' ');
  } catch {
    return `${item.currencyCode} ${value.toFixed(2)}`;
  }
}
