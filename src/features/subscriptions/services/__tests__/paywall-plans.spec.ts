import { describe, expect, it } from 'bun:test';

import {
  getPaywallCtaLabel,
  getPaywallFootnote,
  getPaywallPlans,
} from '@/features/subscriptions/services/paywall-plans';
import type { RevenueCatPackage } from '@/features/subscriptions/services/revenuecat';

function makePackage(overrides: Partial<RevenueCatPackage> = {}): RevenueCatPackage {
  return {
    identifier: '$rc_monthly',
    productIdentifier: 'premium_monthly',
    period: 'monthly',
    title: 'Mensal',
    description: 'Assinatura mensal',
    priceString: 'R$ 29,90',
    price: 29.9,
    currencyCode: 'BRL',
    pricePerMonthString: 'R$ 29,90',
    freeTrialDays: null,
    ...overrides,
  };
}

const monthly = makePackage();
const annual = makePackage({
  identifier: '$rc_annual',
  productIdentifier: 'premium_annual',
  period: 'annual',
  title: 'Anual',
  priceString: 'R$ 299,00',
  price: 299,
  pricePerMonthString: 'R$ 24,92',
  freeTrialDays: 7,
});

describe('planos da paywall', () => {
  it('coloca o anual antes do mensal, independente da ordem da oferta', () => {
    const plans = getPaywallPlans([monthly, annual]);

    expect(plans.map((plan) => plan.period)).toEqual(['annual', 'monthly']);
  });

  it('descreve o anual com o teste grátis e o preço do ciclo inteiro', () => {
    const [plan] = getPaywallPlans([annual, monthly]);

    expect(plan?.title).toBe('Plano anual');
    expect(plan?.subtitle).toBe('7 dias grátis, depois R$ 299,00/ano');
    expect(plan?.monthlyPriceString).toBe('R$ 24,92');
  });

  it('calcula a economia do anual contra doze mensais, arredondando para baixo', () => {
    const [plan] = getPaywallPlans([annual, monthly]);

    expect(plan?.badge).toBe('ECONOMIZE 16%');
  });

  it('não promete economia sem mensal para comparar nem quando ela é irrisória', () => {
    expect(getPaywallPlans([annual])[0]?.badge).toBeNull();

    const quaseIgual = makePackage({ ...annual, price: 350 });

    expect(getPaywallPlans([quaseIgual, monthly])[0]?.badge).toBeNull();
  });

  it('rateia o anual por mês quando a loja não manda o valor pronto', () => {
    const semRateio = makePackage({ ...annual, pricePerMonthString: null, price: 298.8 });
    const [plan] = getPaywallPlans([semRateio, monthly]);

    expect(plan?.monthlyPriceString).toBe('R$ 24,90');
  });

  it('descreve o mensal como cancelável e ignora períodos que a tela não desenha', () => {
    const plans = getPaywallPlans([
      monthly,
      makePackage({ identifier: '$rc_weekly', period: 'other' }),
    ]);

    expect(plans).toHaveLength(1);
    expect(plans[0]?.subtitle).toBe('Renova todo mês · sem fidelidade');
    expect(plans[0]?.monthlyPriceString).toBe('R$ 29,90');
  });
});

describe('botão e letra miúda', () => {
  it('oferece o teste grátis quando o plano marcado tem trial', () => {
    const [plan] = getPaywallPlans([annual]);

    expect(getPaywallCtaLabel(plan)).toBe('Começar 7 dias grátis');
    expect(getPaywallFootnote(plan)).toBe(
      'Sem cobrança até o fim do teste. Depois, cobrança recorrente via App Store ou Google Play.',
    );
  });

  it('mostra o preço no botão quando não há trial, e assina direto sem plano marcado', () => {
    const [plan] = getPaywallPlans([monthly]);

    expect(getPaywallCtaLabel(plan)).toBe('Assinar por R$ 29,90/mês');
    expect(getPaywallCtaLabel(undefined)).toBe('Assinar agora');
    expect(getPaywallFootnote(plan)).toBe('Cobrança recorrente via App Store ou Google Play.');
  });
});
