import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { getPaywallCopy } from '@/features/subscriptions/services/paywall-copy';
import { PREMIUM_IMAGES_PER_NODE } from '@/features/subscriptions/services/plan-access';
import {
  getPaywallFootnote,
  getPaywallPlans,
  type PaywallPlan,
} from '@/features/subscriptions/services/paywall-plans';
import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { useRevenueCatSubscription } from '@/features/subscriptions/hooks/use-revenuecat-subscription';
import {
  formatBillingLine,
  formatUsageLimit,
  getStoreName,
  isUnlimited,
  resolveEntitlement,
} from '@/features/subscriptions/services/subscription-summary';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppIconTile } from '@/shared/components/ui/brand-mark';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { IconButton } from '@/shared/components/ui/icon-button';
import { ListDivider, ListGroup, ListRow } from '@/shared/components/ui/list-row';
import { Radio } from '@/shared/components/ui/radio';
import { Screen } from '@/shared/components/ui/screen';
import { Spinner } from '@/shared/components/ui/spinner';
import { LegalFooter } from '@/shared/components/ui/legal-footer';
import { usePrimaryGradient } from '@/shared/design/use-colors';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { cn } from '@/shared/lib/cn';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function SubscriptionRoute() {
  return (
    <ModalScreenProviders>
      <SubscriptionScreen />
    </ModalScreenProviders>
  );
}

function SubscriptionScreen() {
  const subscriptionScreen = useSubscriptionScreen();
  const {
    chosenPackage,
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
  } = subscriptionScreen;

  return (
    <SubscriptionContent
      chosenPackage={chosenPackage}
      copy={copy}
      entitlement={entitlement}
      errorMessage={errorMessage}
      isActive={isActive}
      plans={plans}
      pullToRefresh={pullToRefresh}
      selectedPlan={selectedPlan}
      server={server}
      setChosenPackage={setChosenPackage}
      subscription={subscription}
    />
  );
}

function useSubscriptionScreen() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const subscription = useRevenueCatSubscription();
  const planAccess = usePlanAccess();
  const pullToRefresh = usePullToRefresh(subscription.refetchAll);
  const [chosenPackage, setChosenPackage] = useState<string | null>(null);

  const server = subscription.serverSubscription;
  const entitlement = resolveEntitlement(subscription.entitlement, server);
  const isActive = planAccess.isPremium;
  const errorMessage =
    subscription.revenueCatError ??
    (subscription.serverError ? getApiErrorMessage(subscription.serverError) : null);
  const plans = getPaywallPlans(subscription.packages);
  const selectedPlan = plans.find((plan) => plan.packageIdentifier === chosenPackage) ?? plans[0];
  const freeLimit = server?.limits.nodes;
  const freeLimitLabel =
    freeLimit !== undefined && !isUnlimited(freeLimit) ? formatUsageLimit(freeLimit) : null;

  return {
    chosenPackage,
    copy: getPaywallCopy(reason, freeLimitLabel),
    entitlement,
    errorMessage,
    isActive,
    plans,
    pullToRefresh,
    selectedPlan,
    server,
    setChosenPackage,
    subscription,
  };
}

type SubscriptionScreenState = ReturnType<typeof useSubscriptionScreen>;

function SubscriptionContent({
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
}: SubscriptionScreenState) {
  return (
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
  );
}

function SubscriptionHeader({ subscription }: Pick<SubscriptionScreenState, 'subscription'>) {
  return (
    <View className="flex-row items-center justify-between py-3">
      <IconButton accessibilityLabel="Fechar" icon="close" onPress={() => router.back()} />
      {subscription.isSupported && subscription.hasApiKey ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: subscription.isRestoring }}
          disabled={subscription.isRestoring}
          hitSlop={8}
          onPress={() => subscription.restore()}>
          <Text className="font-sans-semibold text-[15px] text-muted-foreground">
            {subscription.isRestoring ? 'Restaurando…' : 'Restaurar compra'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function SubscriptionPlan({
  copy,
  entitlement,
  isActive,
  plans,
  selectedPlan,
  server,
  setChosenPackage,
  subscription,
}: Pick<
  SubscriptionScreenState,
  | 'copy'
  | 'entitlement'
  | 'isActive'
  | 'plans'
  | 'selectedPlan'
  | 'server'
  | 'setChosenPackage'
  | 'subscription'
>) {
  if (isActive)
    return (
      <ActivePlan
        billingLine={formatBillingLine(
          entitlement,
          subscription.packages.find(
            (item) => item.productIdentifier === entitlement?.productIdentifier,
          ),
        )}
        canManage={subscription.isSupported && subscription.hasApiKey}
        storeName={getStoreName(entitlement?.store ?? null)}
        usedLabel={
          server
            ? `${server.usage.nodes} ${server.usage.nodes === 1 ? 'item' : 'itens'} cadastrados`
            : null
        }
        onManage={subscription.openManagement}
      />
    );
  return (
    <InactivePlan
      copy={copy}
      plans={plans}
      selectedPlan={selectedPlan}
      setChosenPackage={setChosenPackage}
      subscription={subscription}
    />
  );
}

function InactivePlan({
  copy,
  plans,
  selectedPlan,
  setChosenPackage,
  subscription,
}: Pick<
  SubscriptionScreenState,
  'copy' | 'plans' | 'selectedPlan' | 'setChosenPackage' | 'subscription'
>) {
  return (
    <>
      <View className="items-center gap-2 px-1">
        <Text className="text-center font-sans-extrabold text-[26px] leading-[30px] tracking-[-0.8px] text-foreground">
          {copy.title}
        </Text>
        <Text className="text-center font-sans text-[15px] leading-[22px] text-muted-foreground">
          {copy.subtitle}
        </Text>
      </View>
      <View className="gap-3.5">
        {copy.benefits.map((benefit) => (
          <View className="flex-row items-center gap-3" key={benefit}>
            <View className="h-[26px] w-[26px] items-center justify-center rounded-full bg-accent">
              <AppIcon colorClassName="accent-primary" name="check" size={14} strokeWidth={3} />
            </View>
            <Text className="font-sans-semibold text-[15px] text-foreground">{benefit}</Text>
          </View>
        ))}
      </View>
      <PlanAvailability
        plans={plans}
        selectedPlan={selectedPlan}
        setChosenPackage={setChosenPackage}
        subscription={subscription}
      />
    </>
  );
}

function PlanAvailability({
  plans,
  selectedPlan,
  setChosenPackage,
  subscription,
}: Pick<SubscriptionScreenState, 'plans' | 'selectedPlan' | 'setChosenPackage' | 'subscription'>) {
  if (!subscription.isSupported)
    return <Notice text="As compras estão disponíveis nos aplicativos Android e iOS." />;
  if (!subscription.hasApiKey)
    return (
      <Notice text="As assinaturas estão indisponíveis no momento. Tente novamente mais tarde." />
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
        <Notice text="Não foi possível carregar as opções da loja. Verifique sua conexão e tente novamente." />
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

function SubscriptionError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text className="text-center font-sans text-[14px] leading-5 text-destructive-foreground">
      {message}
    </Text>
  );
}

function SubscriptionCta({
  isActive,
  plans,
  selectedPlan,
  subscription,
}: Pick<SubscriptionScreenState, 'isActive' | 'plans' | 'selectedPlan' | 'subscription'>) {
  if (
    isActive ||
    !selectedPlan ||
    plans.length === 0 ||
    !subscription.isSupported ||
    !subscription.hasApiKey
  )
    return null;
  return (
    <View className="gap-3">
      <Button
        label={ctaLabel(selectedPlan)}
        pending={subscription.pendingPackage !== null}
        onPress={() => subscription.purchase(selectedPlan.packageIdentifier)}
      />
      <Text className="text-center font-sans text-[12px] leading-[19px] text-muted-foreground-3">
        {getPaywallFootnote(selectedPlan)} Cobrança recorrente via App Store ou Google Play.
      </Text>
    </View>
  );
}

function PremiumHero() {
  const gradient = usePrimaryGradient();

  return (
    <LinearGradient
      colors={gradient}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={{ borderRadius: 28 }}>
      <View className="h-[220px] items-center justify-center gap-2.5 overflow-hidden">
        <View className="absolute left-4 top-6 -rotate-12 opacity-90">
          <Icon3D name="chave" size={64} />
        </View>
        <View className="absolute bottom-5 right-4 rotate-12 opacity-90">
          <Icon3D name="fone-de-ouvido" size={64} />
        </View>
        <AppIconTile size={104} />
        <View className="rounded-sm bg-card px-3.5 py-1.5">
          <Text className="font-sans-extrabold text-[13px] tracking-[0.5px] text-primary">
            PREMIUM
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}

type PlanOptionProps = {
  plan: PaywallPlan;
  selected: boolean;
  onSelect: (packageIdentifier: string) => void;
};

function PlanOption({ plan, selected, onSelect }: PlanOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={cn(
        'flex-row items-center gap-3.5 rounded-2xl border-2 px-4 py-4 active:opacity-80',
        selected ? 'border-primary bg-success-subtle' : 'border-border bg-card',
      )}
      onPress={() => onSelect(plan.packageIdentifier)}>
      <Radio selected={selected} variant="dot" />
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="font-sans-bold text-[16px] text-foreground">{plan.title}</Text>
          {plan.badge ? (
            <View className="rounded-full bg-primary px-2 py-0.5">
              <Text className="font-sans-extrabold text-[10px] tracking-[0.4px] text-primary-foreground">
                {plan.badge}
              </Text>
            </View>
          ) : null}
        </View>
        <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground">{plan.subtitle}</Text>
      </View>
      <View className="items-end">
        <Text className="font-sans-extrabold text-[20px] tracking-[-0.5px] text-foreground">
          {plan.monthlyPriceString}
        </Text>
        <Text className="font-sans text-[12px] text-muted-foreground">por mês</Text>
      </View>
    </Pressable>
  );
}

function ctaLabel(plan: PaywallPlan): string {
  if (plan.freeTrialDays) {
    return `Começar ${plan.freeTrialDays === 1 ? '1 dia' : `${plan.freeTrialDays} dias`} grátis`;
  }
  return `Assinar por ${plan.monthlyPriceString}/mês`;
}

type ActivePlanProps = {
  billingLine: string | null;
  usedLabel: string | null;
  storeName: string;
  canManage: boolean;
  onManage: () => void;
};

function ActivePlan({ billingLine, usedLabel, storeName, canManage, onManage }: ActivePlanProps) {
  return (
    <View className="gap-5">
      <View className="items-center gap-2 px-1">
        <Text className="text-center font-sans-extrabold text-[26px] leading-[30px] tracking-[-0.8px] text-foreground">
          Você é Premium
        </Text>
        <Text className="text-center font-sans text-[15px] leading-[22px] text-muted-foreground">
          {[usedLabel, billingLine].filter(Boolean).join(' · ') || 'Itens e ambientes ilimitados.'}
        </Text>
      </View>
      <Card className="flex-row items-center gap-3 px-4 py-3.5" variant="accent">
        <Icon3D name="confirmacao" size={40} />
        <Text className="min-w-0 flex-1 font-sans-semibold text-[15px] leading-5 text-foreground">
          Itens e ambientes ilimitados e até {PREMIUM_IMAGES_PER_NODE} fotos por item, neste
          aparelho e em qualquer outro com a sua conta.
        </Text>
      </Card>
      {canManage ? (
        <ListGroup>
          <ListRow icon="calendar" title={`Gerenciar na ${storeName}`} onPress={onManage} />
          <ListDivider />
          <ListRow
            chevron={false}
            icon="close"
            title="Cancelar assinatura"
            value={storeName}
            onPress={onManage}
          />
        </ListGroup>
      ) : null}
    </View>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <View className="rounded-lg bg-inset px-4 py-3.5">
      <Text className="text-center font-sans text-[14px] leading-5 text-muted-foreground">
        {text}
      </Text>
    </View>
  );
}
