import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, Platform, ScrollView, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signOut } from '@/features/auth/services/apis';
import { useDeleteAccountMutation } from '@/features/users/hooks/use-delete-account-mutation';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { openUrl } from '@/shared/lib/open-url';
import { ApiRequestError } from '@/shared/services/api-error';

const STORE_SUBSCRIPTIONS_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions';

export default function DeleteAccountScreen() {
  const deletion = useDeleteAccountMutation();
  const queryClient = useQueryClient();
  const { refreshSession } = useAuthSession();
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string>();

  async function removeAccount(): Promise<void> {
    setError(undefined);
    try {
      await deletion.mutateAsync();
      setDeleted(true);
      queryClient.clear();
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
      'Seus ambientes, itens, fotos e lembretes serão excluídos. Esta ação não pode ser desfeita.',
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

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="grow gap-5 pb-6"
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}>
        <ScreenHeader
          showBack={!deleted}
          subtitle={
            deleted ? 'Seu acesso e seus dados foram removidos.' : 'A exclusão é permanente.'
          }
          title={deleted ? 'Conta excluída' : 'Excluir conta'}
        />
        {deleted ? (
          <>
            <Text className="font-sans text-[15px] leading-6 text-muted-foreground">
              As fotos serão apagadas do armazenamento em segundo plano. Uma assinatura ativa deve
              ser cancelada na loja.
            </Text>
            <View className="flex-1" />
            <Button label="Voltar para entrar" onPress={() => void finish()} />
          </>
        ) : (
          <>
            <Text className="font-sans text-[15px] leading-6 text-muted-foreground">
              Vamos excluir sua conta, seus ambientes, itens, fotos, lixeira e lembretes. Você será
              desconectado de todos os dispositivos e não poderá recuperar esses dados.
            </Text>
            <Card className="gap-3 p-4" variant="outlined">
              <View className="flex-row items-center gap-3">
                <Icon3D name="caixa-aberta" size={36} />
                <Text className="min-w-0 flex-1 font-sans-bold text-[15px] text-foreground">
                  Tem uma assinatura ativa?
                </Text>
              </View>
              <Text className="font-sans text-[14px] leading-5 text-muted-foreground">
                Excluir a conta não cancela a cobrança da App Store ou Google Play. Cancele a
                assinatura na loja para evitar novas cobranças.
              </Text>
              <Button
                label="Gerenciar assinatura na loja"
                size="md"
                variant="secondary"
                onPress={() => void openUrl(STORE_SUBSCRIPTIONS_URL)}
              />
            </Card>
            <FormError message={error} />
            <View className="flex-1" />
            <Button
              label="Excluir minha conta"
              pending={deletion.isPending}
              variant="danger"
              onPress={confirmDeletion}
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
