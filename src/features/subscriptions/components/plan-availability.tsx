import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PlanNotice } from '@/features/subscriptions/components/plan-notice';
import { PlanOption } from '@/features/subscriptions/components/plan-option';
import type { SubscriptionState } from '@/features/subscriptions/hooks/use-subscription';
import { Button } from '@/shared/components/ui/button';
import { Spinner } from '@/shared/components/ui/spinner';

type PlanAvailabilityProps = Pick<
  SubscriptionState,
  'plans' | 'selectedPlan' | 'setChosenPackage' | 'subscription'
>;

export function PlanAvailability({
  plans,
  selectedPlan,
  setChosenPackage,
  subscription,
}: PlanAvailabilityProps) {
  const { t } = useTranslation(['subscriptions', 'common']);

  if (!subscription.hasApiKey)
    return <PlanNotice text={t('subscriptions:availability.unavailable')} />;
  if (subscription.isLoading)
    return (
      <View className="items-center py-6">
        <Spinner />
      </View>
    );
  if (plans.length === 0)
    return (
      <View className="gap-3">
        <PlanNotice text={t('subscriptions:availability.loadFailed')} />
        <Button
          label={t('common:retry')}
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
