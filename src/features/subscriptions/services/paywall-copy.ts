import {
  FREE_IMAGES_PER_NODE,
  PREMIUM_IMAGES_PER_NODE,
} from '@/features/subscriptions/services/plan-access';

export type PaywallCopy = {
  title: string;
  subtitle: string;
  benefits: string[];
};

const photosBenefit = `Até ${PREMIUM_IMAGES_PER_NODE} fotos por item`;
const itemsBenefits = ['Itens ilimitados', 'Ambientes ilimitados'];
const cancelBenefit = 'Cancele quando quiser';

export function getPaywallCopy(
  reason: string | undefined,
  freeLimitLabel: string | null,
): PaywallCopy {
  if (reason === 'photos') {
    return {
      title: photosBenefit,
      subtitle: `No plano gratuito cada item guarda ${FREE_IMAGES_PER_NODE} foto. Com o Premium são até ${PREMIUM_IMAGES_PER_NODE}, e você escolhe qual é a capa.`,
      benefits: [photosBenefit, ...itemsBenefits, cancelBenefit],
    };
  }

  return {
    title: 'Guarde tudo, sem limite',
    subtitle: freeLimitLabel
      ? `O plano gratuito vai até ${freeLimitLabel} itens. Com o Premium você cadastra quantos quiser.`
      : 'Com o Premium você cadastra quantos itens quiser.',
    benefits: [...itemsBenefits, photosBenefit, cancelBenefit],
  };
}
