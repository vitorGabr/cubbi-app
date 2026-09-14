import { View } from 'react-native';

import { PlanNotice } from '@/features/subscriptions/components/plan-notice';
import { PlanOption } from '@/features/subscriptions/components/plan-option';
import type { SubscriptionScreenState } from '@/features/subscriptions/hooks/use-subscription-screen';
import { Button } from '@/shared/components/ui/button';
import { Spinner } from '@/shared/components/ui/spinner';

type PlanAvailabilityProps = Pick<
  SubscriptionScreenState,
  'plans' | 'selectedPlan' | 'setChosenPackage' | 'subscription'
>;

export function PlanAvailability({
  plans,
  selectedPlan,
  setChosenPackage,
  subscription,
}: PlanAvailabilityProps) {
  if (!subscription.isSupported)
    return <PlanNotice text="As compras estão disponíveis nos aplicativos Android e iOS." />;
  if (!subscription.hasApiKey)
    return (
      <PlanNotice text="As assinaturas estão indisponíveis no momento. Tente novamente mais tarde." />
    );
  if (subscription.isLoading)
    return (
      <View className="items-center py-6">
        <Spinner />
      </View>
    );
  if (plans.length === 0)
    return (
      <View className="gap-3">
        <PlanNotice text="Não foi possível carregar as opções da loja. Verifique sua conexão e tente novamente." />
        <Button
          label="Tentar novamente"
          size="md"
          variant="secondary"
          onPress={() => void subscription.refresh()}
        />
      </View>
    );
  return (
    <View className="gap-2.5">
      {plans.map((plan) => (
        <PlanOption
          key={plan.packageIdentifier}
          plan={plan}
          selected={plan.packageIdentifier === selectedPlan?.packageIdentifier}
          onSelect={setChosenPackage}
        />
      ))}
    </View>
  );
}
