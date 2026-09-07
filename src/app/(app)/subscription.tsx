import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Spinner } from 'panelui-native/components/spinner';
import { useState } from 'react';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import {
  type PaywallBenefit,
  PaywallBenefits,
} from '@/features/subscriptions/components/paywall-benefits';
import { PaywallHero } from '@/features/subscriptions/components/paywall-hero';
import { PaywallPlanOption } from '@/features/subscriptions/components/paywall-plan-option';
import { SubscriptionActionsCard } from '@/features/subscriptions/components/subscription-actions-card';
import { SubscriptionHeader } from '@/features/subscriptions/components/subscription-header';
import { SubscriptionPlanCard } from '@/features/subscriptions/components/subscription-plan-card';
import { SubscriptionUsageCards } from '@/features/subscriptions/components/subscription-usage-cards';
import { useRevenueCatSubscription } from '@/features/subscriptions/hooks/use-revenuecat-subscription';
import {
  getPaywallCtaLabel,
  getPaywallFootnote,
  getPaywallPlans,
} from '@/features/subscriptions/services/paywall-plans';
import {
  formatBillingLine,
  formatUsageLimit,
  getPlanName,
  getStoreName,
  getUsageMeters,
  isAppleStore,
  isUnlimited,
  resolveEntitlement,
} from '@/features/subscriptions/services/subscription-summary';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function SubscriptionScreen() {
  const { session } = useAuthSession();
  const subscription = useRevenueCatSubscription();
  const pullToRefresh = usePullToRefresh(subscription.refetchAll);
  const [chosenPackage, setChosenPackage] = useState<string | null>(null);

  const server = subscription.serverSubscription;
  const entitlement = resolveEntitlement(subscription.entitlement, server);
  const isActive = subscription.hasActiveEntitlement || server?.plan === 'pro';
  const errorMessage =
    subscription.revenueCatError ??
    (subscription.serverError ? getApiErrorMessage(subscription.serverError) : null);

  if (!isActive) {
    const plans = getPaywallPlans(subscription.packages);
    const selectedPlan = plans.find((plan) => plan.packageIdentifier === chosenPackage) ?? plans[0];
    const freeLimit = server?.limits.nodes;

    return (
      <Screen className="bg-primary" contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <ScrollView
          className="bg-background"
          contentContainerClassName="pb-8"
          refreshControl={
            <RefreshControl
              colors={[colors.primary]}
              refreshing={pullToRefresh.refreshing}
              tintColor={colors.primaryForeground}
              onRefresh={pullToRefresh.onRefresh}
            />
          }
          showsVerticalScrollIndicator={false}>
          <PaywallHero
            restoring={subscription.isRestoring}
            onClose={() => router.back()}
            onRestore={() => subscription.restore()}
          />

          <View className="-mt-10 mx-4 gap-6 rounded-2xl bg-card px-5 pb-6 pt-7">
            <PaywallBenefits
              benefits={getBenefits(
                freeLimit !== undefined && !isUnlimited(freeLimit)
                  ? formatUsageLimit(freeLimit)
                  : null,
              )}
            />

            {!subscription.isSupported ? (
              <Notice text="As compras estão disponíveis nos aplicativos Android e iOS." />
            ) : !subscription.hasApiKey ? (
              <Notice text="As assinaturas estão indisponíveis no momento. Tente novamente mais tarde." />
            ) : subscription.isLoading ? (
              <View className="items-center py-8">
                <Spinner />
              </View>
            ) : plans.length === 0 ? (
              <View className="gap-3">
                <Notice text="Não foi possível carregar as opções da loja. Verifique sua conexão e tente novamente." />
                <Button
                  label="Tentar novamente"
                  size="md"
                  variant="secondary"
                  onPress={() => void subscription.refresh()}
                />
              </View>
            ) : (
              <>
                <View className="gap-3">
                  {plans.map((plan) => (
                    <PaywallPlanOption
                      key={plan.packageIdentifier}
                      plan={plan}
                      selected={plan.packageIdentifier === selectedPlan?.packageIdentifier}
                      onSelect={setChosenPackage}
                    />
                  ))}
                </View>

                <View className="gap-3">
                  <Button
                    disabled={selectedPlan === undefined}
                    label={getPaywallCtaLabel(selectedPlan)}
                    pending={subscription.pendingPackage !== null}
                    onPress={() => {
                      if (selectedPlan !== undefined) {
                        subscription.purchase(selectedPlan.packageIdentifier);
                      }
                    }}
                  />
                  <Text className="px-4 text-center font-sans text-[15px] leading-5.5 text-muted-foreground-3">
                    {getPaywallFootnote(selectedPlan)}
                  </Text>
                </View>
              </>
            )}

            {errorMessage ? (
              <Text className="text-center font-sans text-sm leading-5 text-destructive">
                {errorMessage}
              </Text>
            ) : null}

            <LegalFooter />
          </View>
        </ScrollView>
      </Screen>
    );
  }

  const activePackage = subscription.packages.find(
    (item) => item.productIdentifier === entitlement?.productIdentifier,
  );
  const storeName = getStoreName(entitlement?.store ?? null);

  return (
    <Screen className="bg-foreground" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <ScrollView
        className="bg-background"
        contentContainerClassName="pb-10"
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            refreshing={pullToRefresh.refreshing}
            tintColor={colors.primary}
            onRefresh={pullToRefresh.onRefresh}
          />
        }
        showsVerticalScrollIndicator={false}>
        <SubscriptionHeader />

        <View className="-mt-12 gap-6 px-6">
          <SubscriptionPlanCard
            billing={{
              title: `Cobrado pela ${storeName}`,
              // A loja não expõe a conta usada na compra; mostramos a conta do app.
              subtitle: session?.user.email ?? null,
              isApple: isAppleStore(entitlement?.store ?? null),
              onManage: subscription.openManagement,
            }}
            billingLine={formatBillingLine(entitlement, activePackage)}
            description={null}
            planName={getPlanName(server?.plan ?? 'pro')}
          />

          {server ? <SubscriptionUsageCards meters={getUsageMeters(server)} /> : null}

          {subscription.isSupported && subscription.hasApiKey ? (
            <SubscriptionActionsCard
              actions={[
                {
                  icon: 'refresh',
                  title: 'Restaurar compras',
                  subtitle: 'Trocou de aparelho? Recupere aqui.',
                  pending: subscription.isRestoring,
                  onPress: () => subscription.restore(),
                },
                {
                  icon: 'calendar',
                  title: `Gerenciar na ${storeName}`,
                  trailing: 'external',
                  onPress: subscription.openManagement,
                },
              ]}
            />
          ) : null}

          {errorMessage ? (
            <Text className="text-center font-sans text-sm leading-5 text-destructive">
              {errorMessage}
            </Text>
          ) : null}

          <View className="items-center gap-1 pt-2">
            <Pressable
              accessibilityRole="button"
              className="active:opacity-70"
              hitSlop={8}
              onPress={subscription.openManagement}>
              <Text className="font-sans text-[17px] text-muted-foreground-3">
                Cancelar assinatura
              </Text>
            </Pressable>
            <Text className="font-sans text-[13px] text-muted-foreground-3">
              O cancelamento é feito nos ajustes da {storeName}.
            </Text>
          </View>

          <LegalFooter />
        </View>
      </ScrollView>
    </Screen>
  );
}

/**
 * Teto do plano pago. O `/me/subscription` só devolve os limites do plano atual do usuário, então
 * o valor do pro vem daqui e precisa acompanhar `PRO_PLAN_LIMITS` na API.
 */
const proNodeLimitLabel = '10.000';

/**
 * A única coisa que o plano pago muda na API é o teto de nodes (`PRO_PLAN_LIMITS`). Fotos,
 * lembretes e busca valem nos dois planos, então a lista fala só do que o teto destrava — nada de
 * prometer voz ou compartilhamento que não existem.
 */
function getBenefits(freeLimitLabel: string | null): PaywallBenefit[] {
  return [
    {
      title: `Até ${proNodeLimitLabel} itens cadastrados`,
      subtitle:
        freeLimitLabel === null
          ? 'O plano grátis tem um teto de itens'
          : `O plano grátis para em ${freeLimitLabel} itens`,
    },
    {
      title: 'Espaços, cômodos e caixas sem susto',
      subtitle: 'Tudo o que você organiza conta no mesmo teto',
    },
    {
      title: 'Fotos sem bloqueio',
      subtitle: 'No limite, até o envio de fotos para de funcionar',
    },
    { title: 'Cancele quando quiser', subtitle: 'Direto na loja, sem burocracia' },
  ];
}

/** O aviso de renovação e os links legais que as lojas exigem em qualquer tela de compra. */
function LegalFooter() {
  return (
    <View className="gap-3 pt-2">
      <Text className="text-center font-sans text-xs leading-5 text-muted-foreground">
        O pagamento será cobrado pela loja após a confirmação. A assinatura se renova
        automaticamente pelo preço e período exibidos, salvo cancelamento pelo menos 24 horas antes
        do fim do período atual. Gerencie ou cancele a renovação nos ajustes de assinaturas da loja.
      </Text>
      <View className="flex-row flex-wrap justify-center gap-5">
        <LegalLink
          label="Política de privacidade"
          url="https://onde-ta-site.vercel.app/politica-de-privacidade"
        />
        <LegalLink
          label="Termos de uso"
          url="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
        />
      </View>
    </View>
  );
}

function LegalLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      hitSlop={8}
      onPress={() => {
        void Linking.openURL(url).catch(() =>
          Alert.alert('Não foi possível abrir o link', 'Verifique sua conexão e tente novamente.'),
        );
      }}>
      <Text className="font-sans text-xs text-accent-foreground underline">{label}</Text>
    </Pressable>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <View className="rounded-xl bg-muted p-5">
      <Text className="font-sans text-sm leading-5 text-muted-foreground-2">{text}</Text>
    </View>
  );
}
