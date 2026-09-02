import type { RevenueCatPackage } from '@/features/subscriptions/services/revenuecat';

/**
 * Um cartão de plano da paywall. Tudo já vem em texto porque a tela só escolhe e mostra —
 * a conta de economia e de preço por mês fica aqui, onde dá para testar.
 */
export type PaywallPlan = {
  packageIdentifier: string;
  period: 'annual' | 'monthly';
  title: string;
  /** "7 dias grátis, depois R$ 299,00/ano" ou "Cancele quando quiser". */
  subtitle: string;
  /** O preço rateado por mês, para os dois cartões falarem a mesma unidade. */
  monthlyPriceString: string;
  /** "ECONOMIZE 30%". Só o anual tem, e só quando existe mensal para comparar. */
  badge: string | null;
  freeTrialDays: number | null;
};

const periodTitles: Record<PaywallPlan['period'], string> = {
  annual: 'Anual',
  monthly: 'Mensal',
};

const periodSuffixes: Record<PaywallPlan['period'], string> = {
  annual: '/ano',
  monthly: '/mês',
};

/**
 * Anual primeiro: é o plano com desconto e o que a paywall pré-seleciona. Pacotes de outros
 * períodos ficam de fora — a oferta do painel só tem esses dois e a tela não sabe desenhar mais.
 */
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

/** O botão principal muda de promessa conforme o plano marcado tem ou não período de teste. */
export function getPaywallCtaLabel(plan: PaywallPlan | undefined): string {
  if (plan?.freeTrialDays) {
    return `Começar ${formatTrialDays(plan.freeTrialDays)} grátis`;
  }

  return 'Assinar agora';
}

/** A letra miúda embaixo do botão: sem trial não existe "fim do teste" para prometer. */
export function getPaywallFootnote(plan: PaywallPlan | undefined): string {
  if (plan?.freeTrialDays) {
    return 'Sem cobrança até o fim do teste. Cancele a qualquer momento.';
  }

  return 'Renovação automática. Cancele a qualquer momento.';
}

function formatPlanSubtitle(item: RevenueCatPackage, period: PaywallPlan['period']): string {
  const cycle = `${item.priceString}${periodSuffixes[period]}`;

  if (item.freeTrialDays) {
    return `${formatTrialDays(item.freeTrialDays)} grátis, depois ${cycle}`;
  }

  return period === 'monthly' ? 'Cancele quando quiser' : `Cobrado ${cycle}`;
}

function formatTrialDays(days: number): string {
  return days === 1 ? '1 dia' : `${days} dias`;
}

/**
 * Economia do anual contra doze mensais. Arredonda para baixo para nunca prometer mais do que
 * a loja entrega, e some abaixo de 5% porque um selo "ECONOMIZE 2%" só chama atenção para o pouco.
 */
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

/**
 * Formata com a moeda do produto, no locale do app. Só é usado quando a loja não manda o preço
 * rateado pronto — o formato dela ganha sempre que existir.
 */
function formatMoney(value: number, item: RevenueCatPackage): string {
  try {
    // O Intl separa símbolo e valor com espaço inquebrável; o RN não quebra ali de todo jeito.
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: item.currencyCode })
      .format(value)
      .replace(/ /g, ' ');
  } catch {
    return `${item.currencyCode} ${value.toFixed(2)}`;
  }
}
