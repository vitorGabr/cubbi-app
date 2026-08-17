import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useRevenueCatSubscription } from '@/features/subscriptions/hooks/use-revenuecat-subscription';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { colors } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function SubscriptionScreen() {
  const subscription = useRevenueCatSubscription();
  const isActive =
    subscription.hasActiveEntitlement || subscription.serverSubscription?.plan === 'pro';
  const errorMessage =
    subscription.revenueCatError ??
    (subscription.serverError ? getApiErrorMessage(subscription.serverError) : null);

  return (
    <Screen contentClassName="px-0">
      <ScrollView contentContainerClassName="gap-5 px-6 pb-8">
        <ScreenHeader title="Assinatura" subtitle="Mais espaço para organizar sua casa" />

        <View className="gap-4 rounded-xl border border-primary/20 bg-primary/5 p-5">
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-lg bg-primary">
              <AppIcon color={colors.primaryForeground} name="flash" size={24} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="font-sans-extrabold text-lg text-foreground">
                {isActive ? 'Plano Pro ativo' : 'Plano gratuito'}
              </Text>
              <Text className="mt-0.5 font-sans text-sm text-muted-foreground-2">
                {isActive
                  ? 'Seu acesso premium está liberado.'
                  : 'Escolha um plano para liberar mais recursos.'}
              </Text>
            </View>
          </View>

          {subscription.serverSubscription ? (
            <View className="flex-row justify-between border-t border-primary/10 pt-3">
              {/* `inventories` no contrato conta os nodes do topo — os espaços do usuário. */}
              <Text className="font-sans text-sm text-muted-foreground-2">Espaços</Text>
              <Text className="font-sans-bold text-sm text-foreground">
                {subscription.serverSubscription.usage.inventories} /{' '}
                {subscription.serverSubscription.limits.inventories}
              </Text>
            </View>
          ) : null}
        </View>

        {!subscription.isSupported ? (
          <Notice text="As compras estão disponíveis nos aplicativos Android e iOS." />
        ) : !subscription.hasApiKey ? (
          <Notice text="Configure a chave pública do RevenueCat para carregar os planos." />
        ) : subscription.isLoading ? (
          <View className="items-center py-8">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : isActive ? null : subscription.packages.length === 0 ? (
          <View className="gap-3 rounded-xl border border-border-soft bg-white p-5">
            <Text className="font-sans-bold text-foreground">Nenhum plano disponível</Text>
            <Text className="font-sans text-sm leading-5 text-muted-foreground-2">
              Crie um produto e uma oferta no painel do RevenueCat para começar o teste.
            </Text>
            <Button
              label="Tentar novamente"
              size="md"
              onPress={() => void subscription.refresh()}
            />
          </View>
        ) : (
          <View className="gap-3">
            <Text className="font-sans-extrabold text-lg text-foreground">Escolha seu plano</Text>
            {subscription.packages.map((item) => (
              <View
                key={item.identifier}
                className="gap-4 rounded-xl border border-border-soft bg-white p-5">
                <View>
                  <Text className="font-sans-bold text-base text-foreground">{item.title}</Text>
                  <Text className="mt-1 font-sans text-sm leading-5 text-muted-foreground-2">
                    {item.description}
                  </Text>
                </View>
                <Button
                  label={`Assinar por ${item.price}`}
                  pending={subscription.pendingPackage === item.identifier}
                  size="md"
                  onPress={() => subscription.purchase(item.identifier)}
                />
              </View>
            ))}
          </View>
        )}

        {subscription.isSupported && subscription.hasApiKey ? (
          <Button
            label="Restaurar compras"
            pending={subscription.isRestoring}
            variant="secondary"
            size="md"
            onPress={() => subscription.restore()}
          />
        ) : null}

        {errorMessage ? (
          <Text className="text-center font-sans text-sm leading-5 text-destructive">
            {errorMessage}
          </Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <View className="rounded-xl border border-border-soft bg-white p-5">
      <Text className="font-sans text-sm leading-5 text-muted-foreground-2">{text}</Text>
    </View>
  );
}
