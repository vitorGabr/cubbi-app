import { StatusBar } from 'expo-status-bar';
import { RefreshControl, ScrollView, View } from 'react-native';

import { PremiumHero } from '@/features/subscriptions/components/premium-hero';
import { SubscriptionCta } from '@/features/subscriptions/components/subscription-cta';
import { SubscriptionError } from '@/features/subscriptions/components/subscription-error';
import { SubscriptionHeader } from '@/features/subscriptions/components/subscription-header';
import { SubscriptionPlan } from '@/features/subscriptions/components/subscription-plan';
import { useSubscription } from '@/features/subscriptions/hooks/use-subscription';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { LegalFooter } from '@/shared/components/ui/legal-footer';
import { Screen } from '@/shared/components/ui/screen';

export default function SubscriptionRoute() {
  const {
    copy,
    entitlement,
    errorMessage,
    isActive,
    plans,
    pullToRefresh,
    selectedPlan,
    server,
    setChosenPackage,
    subscription,
  } = useSubscription();

  return (
    <ModalScreenProviders>
      <Screen contentClassName="px-0" edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="auto" />
        <ScrollView
          contentContainerClassName="grow gap-6 px-5 pb-4"
          refreshControl={
            <RefreshControl
              colorsClassName="accent-primary"
              refreshing={pullToRefresh.refreshing}
              tintColorClassName="accent-primary"
              onRefresh={pullToRefresh.onRefresh}
            />
          }
          showsVerticalScrollIndicator={false}>
          <SubscriptionHeader subscription={subscription} />
          <PremiumHero />
          <SubscriptionPlan
            {...{
              copy,
              entitlement,
              isActive,
              plans,
              selectedPlan,
              server,
              setChosenPackage,
              subscription,
            }}
          />
          <SubscriptionError message={errorMessage} />
          <View className="flex-1" />
          <SubscriptionCta {...{ isActive, plans, selectedPlan, subscription }} />
          <LegalFooter action="Ao assinar" />
        </ScrollView>
      </Screen>
    </ModalScreenProviders>
  );
}
