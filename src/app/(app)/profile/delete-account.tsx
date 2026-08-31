import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, ScrollView, Text, View } from 'react-native';
import { usePostHog } from 'posthog-react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signOut } from '@/features/auth/services/apis';
import { useDeleteAccountMutation } from '@/features/users/hooks/use-delete-account-mutation';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { ApiRequestError } from '@/shared/services/api-error';

export default function DeleteAccountScreen() {
  const deletion = useDeleteAccountMutation();
  const queryClient = useQueryClient();
  const { refreshSession } = useAuthSession();
  const posthog = usePostHog();
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string>();

  async function removeAccount(): Promise<void> {
    setError(undefined);
    try {
      await deletion.mutateAsync();
      setDeleted(true);
      queryClient.clear();
      posthog.reset();
    } catch (cause: unknown) {
      setError(
        cause instanceof ApiRequestError && cause.statusCode === 409
          ? 'Entre novamente com Apple e volte aqui para excluir sua conta.'
          : 'Não foi possível concluir a exclusão. Verifique sua conexão e tente novamente.',
      );
    }
  }

  function confirmDeletion(): void {
    Alert.alert(
      'Excluir sua conta definitivamente?',
      'Seus espaços, itens, fotos e lembretes serão excluídos. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir conta', style: 'destructive', onPress: () => void removeAccount() },
      ],
    );
  }

  async function finish(): Promise<void> {
    await signOut().catch(() => undefined);
    await refreshSession();
    router.replace('/sign-in');
  }

  async function manageSubscription(): Promise<void> {
    const url =
      Platform.OS === 'ios'
        ? 'https://apps.apple.com/account/subscriptions'
        : 'https://play.google.com/store/account/subscriptions';
    await Linking.openURL(url).catch(() =>
      setError('Não foi possível abrir a loja. Gerencie sua assinatura nos ajustes do aparelho.'),
    );
  }

  return (
    <Screen contentClassName="px-0">
      <ScrollView contentContainerClassName="gap-5 px-6 pb-8">
        <ScreenHeader title={deleted ? 'Conta excluída' : 'Excluir conta'} />
        {deleted ? (
          <>
            <Text accessibilityRole="header" className="font-sans-bold text-xl text-foreground">
              Sua conta foi excluída
            </Text>
            <Text className="font-sans text-base leading-6 text-muted-foreground">
              Seu acesso e seus dados foram removidos. As fotos serão apagadas do armazenamento em
              segundo plano. Uma assinatura ativa deve ser cancelada na loja.
            </Text>
            <Button label="Voltar para entrar" onPress={() => void finish()} />
          </>
        ) : (
          <>
            <Text className="font-sans-bold text-xl text-foreground">A exclusão é permanente</Text>
            <Text className="font-sans text-base leading-6 text-muted-foreground">
              Vamos excluir sua conta, seus espaços, itens, fotos, lixeira e lembretes. Você será
              desconectado de todos os dispositivos e não poderá recuperar esses dados.
            </Text>
            <View className="gap-3 rounded-xl border border-border p-4">
              <Text className="font-sans-bold text-foreground">Tem uma assinatura ativa?</Text>
              <Text className="font-sans text-sm leading-5 text-muted-foreground">
                Excluir a conta não cancela a cobrança da App Store ou Google Play. Cancele a
                assinatura na loja para evitar novas cobranças. Você pode excluir sua conta
                imediatamente, mesmo com uma assinatura ativa.
              </Text>
              <Button
                label="Gerenciar assinatura na loja"
                variant="secondary"
                onPress={() => void manageSubscription()}
              />
            </View>
            {error ? (
              <Text accessibilityRole="alert" className="font-sans text-sm text-destructive">
                {error}
              </Text>
            ) : null}
            <Button
              label="Excluir minha conta"
              variant="danger"
              pending={deletion.isPending}
              onPress={confirmDeletion}
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
