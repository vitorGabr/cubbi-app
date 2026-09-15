import type { RevenueCatPackage } from '@/features/subscriptions/services/revenuecat';

export type PaywallPlan = {
  packageIdentifier: string;
  period: 'annual' | 'monthly';
  title: string;

  subtitle: string;

  monthlyPriceString: string;

  badge: string | null;
  freeTrialDays: number | null;
};

const periodTitles: Record<PaywallPlan['period'], string> = {
  annual: 'Plano anual',
  monthly: 'Plano mensal',
};

const periodSuffixes: Record<PaywallPlan['period'], string> = {
  annual: '/ano',
  monthly: '/mês',
};

export function getPaywallPlans(packages: RevenueCatPackage[]): PaywallPlan[] {
  const annual = packages.find((item) => item.period === 'annual');
  const monthly = packages.find((item) => item.period === 'monthly');
  const plans: PaywallPlan[] = [];

  if (annual !== undefined) {
    plans.push({
      packageIdentifier: annual.identifier,
      period: 'annual',
      title: periodTitles.annual,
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
      title: periodTitles.monthly,
      subtitle: formatPlanSubtitle(monthly, 'monthly'),
      monthlyPriceString: monthly.priceString,
      badge: null,
      freeTrialDays: monthly.freeTrialDays,
    });
  }

  return plans;
}

export function getPaywallCtaLabel(plan: PaywallPlan | undefined): string {
  if (plan === undefined) {
    return 'Assinar agora';
  }

  if (plan.freeTrialDays) {
    return `Começar ${formatTrialDays(plan.freeTrialDays)} grátis`;
  }

  return `Assinar por ${plan.monthlyPriceString}/mês`;
}

export function getPaywallFootnote(plan: PaywallPlan | undefined): string {
  if (plan?.freeTrialDays) {
    return 'Sem cobrança até o fim do teste. Depois, cobrança recorrente via App Store ou Google Play.';
  }

  return 'Cobrança recorrente via App Store ou Google Play.';
}

function formatPlanSubtitle(item: RevenueCatPackage, period: PaywallPlan['period']): string {
  const cycle = `${item.priceString}${periodSuffixes[period]}`;

  if (item.freeTrialDays) {
    return `${formatTrialDays(item.freeTrialDays)} grátis, depois ${cycle}`;
  }

  return period === 'monthly' ? 'Renova todo mês · sem fidelidade' : `Cobrado ${cycle}`;
}

function formatTrialDays(days: number): string {
  return days === 1 ? '1 dia' : `${days} dias`;
}

function formatSavingsBadge(
  annual: RevenueCatPackage,
  monthly: RevenueCatPackage | undefined,
): string | null {
  if (monthly === undefined || monthly.price <= 0 || annual.currencyCode !== monthly.currencyCode) {
    return null;
  }

  const percent = Math.floor((1 - annual.price / (monthly.price * 12)) * 100);

  return percent >= 5 ? `ECONOMIZE ${percent}%` : null;
}

function formatMoney(value: number, item: RevenueCatPackage): string {
  try {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: item.currencyCode })
      .format(value)
      .replace(/ /g, ' ');
  } catch {
    return `${item.currencyCode} ${value.toFixed(2)}`;
  }
}
