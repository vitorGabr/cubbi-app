import { StatusBar } from 'expo-status-bar';
import { Spinner } from 'panelui-native';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { SubscriptionActionsCard } from '@/features/subscriptions/components/subscription-actions-card';
import { SubscriptionHeader } from '@/features/subscriptions/components/subscription-header';
import { SubscriptionPlanCard } from '@/features/subscriptions/components/subscription-plan-card';
import { SubscriptionPlanOptions } from '@/features/subscriptions/components/subscription-plan-options';
import { SubscriptionUsageCards } from '@/features/subscriptions/components/subscription-usage-cards';
import { useRevenueCatSubscription } from '@/features/subscriptions/hooks/use-revenuecat-subscription';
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

  const server = subscription.serverSubscription;
  // Sem SDK (web) o servidor é a única fonte do ciclo — `resolveEntitlement` iguala as duas.
  const entitlement = resolveEntitlement(subscription.entitlement, server);
  const isActive = subscription.hasActiveEntitlement || server?.plan === 'pro';
  const activePackage = subscription.packages.find(
    (item) => item.productIdentifier === entitlement?.productIdentifier,
  );
  const storeName = getStoreName(entitlement?.store ?? null);
  const errorMessage =
    subscription.revenueCatError ??
    (subscription.serverError ? getApiErrorMessage(subscription.serverError) : null);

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
            billing={
              isActive
                ? {
                    title: `Cobrado pela ${storeName}`,
                    // A loja não expõe a conta usada na compra; mostramos a conta do app.
                    subtitle: session?.user.email ?? null,
                    isApple: isAppleStore(entitlement?.store ?? null),
                    onManage: subscription.openManagement,
                  }
                : null
            }
            billingLine={formatBillingLine(entitlement, activePackage)}
            description={isActive ? null : freePlanDescription(server?.limits.nodes)}
            planName={getPlanName(server?.plan ?? (isActive ? 'pro' : 'free'))}
          />

          {server ? <SubscriptionUsageCards meters={getUsageMeters(server)} /> : null}

          {!subscription.isSupported ? (
            <Notice text="As compras estão disponíveis nos aplicativos Android e iOS." />
          ) : !subscription.hasApiKey ? (
            <Notice text="As assinaturas estão indisponíveis no momento. Tente novamente mais tarde." />
          ) : subscription.isLoading ? (
            <View className="items-center py-8">
              <Spinner />
            </View>
          ) : (
            <>
              {!isActive && subscription.packages.length === 0 ? (
                <View className="gap-3 rounded-2xl bg-white p-5">
                  <Text className="font-sans-bold text-foreground">Nenhum plano disponível</Text>
                  <Text className="font-sans text-sm leading-5 text-muted-foreground-2">
                    Não foi possível carregar as opções da loja. Verifique sua conexão e tente
                    novamente.
                  </Text>
                  <Button
                    label="Tentar novamente"
                    size="md"
                    onPress={() => void subscription.refresh()}
                  />
                </View>
              ) : null}

              {!isActive && subscription.packages.length > 0 ? (
                <SubscriptionPlanOptions
                  packages={subscription.packages}
                  pendingPackage={subscription.pendingPackage}
                  onSelect={subscription.purchase}
                />
              ) : null}

              <SubscriptionActionsCard
                actions={[
                  {
                    icon: 'refresh',
                    title: 'Restaurar compras',
                    subtitle: 'Trocou de aparelho? Recupere aqui.',
                    pending: subscription.isRestoring,
                    onPress: () => subscription.restore(),
                  },
                  ...(isActive
                    ? [
                        {
                          icon: 'calendar' as const,
                          title: `Gerenciar na ${storeName}`,
                          trailing: 'external' as const,
                          onPress: subscription.openManagement,
                        },
                      ]
                    : []),
                ]}
              />
            </>
          )}

          {errorMessage ? (
            <Text className="text-center font-sans text-sm leading-5 text-destructive">
              {errorMessage}
            </Text>
          ) : null}

          {isActive ? (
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
          ) : null}

          <View className="gap-3 pt-2">
            <Text className="text-center font-sans text-xs leading-5 text-muted-foreground">
              O pagamento será cobrado pela loja após a confirmação. A assinatura se renova
              automaticamente pelo preço e período exibidos, salvo cancelamento pelo menos 24 horas
              antes do fim do período atual. Gerencie ou cancele a renovação nos ajustes de
              assinaturas da loja.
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
        </View>
      </ScrollView>
    </Screen>
  );
}

/** O teto vem do servidor; sem ele (carregando ou offline) a frase fica genérica. */
function freePlanDescription(nodeLimit: number | undefined): string {
  return nodeLimit === undefined || isUnlimited(nodeLimit)
    ? 'Guarde o essencial sem pagar nada, dentro dos limites.'
    : `Guarde até ${formatUsageLimit(nodeLimit)} itens sem pagar nada. Depois disso, assine para continuar cadastrando.`;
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
    <View className="rounded-2xl bg-white p-5">
      <Text className="font-sans text-sm leading-5 text-muted-foreground-2">{text}</Text>
    </View>
  );
}
