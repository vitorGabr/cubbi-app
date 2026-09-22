import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signOut } from '@/features/auth/services/apis';
import { STORE_SUBSCRIPTIONS_URL } from '@/features/subscriptions/services/revenuecat';
import { useDeleteAccountMutation } from '@/features/users/hooks/use-delete-account-mutation';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { openUrl } from '@/shared/lib/open-url';
import { ApiRequestError } from '@/shared/services/api-error';

export default function DeleteAccountScreen() {
  const { t } = useTranslation(['settings', 'common']);
  const deletion = useDeleteAccountMutation();
  const { refreshSession } = useAuthSession();
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string>();

  async function removeAccount(): Promise<void> {
    setError(undefined);
    try {
      await deletion.mutateAsync(t('settings:deleteAccount.confirmationWord'));
      setDeleted(true);
    } catch (cause: unknown) {
      setError(
        cause instanceof ApiRequestError && cause.statusCode === 409
          ? t('settings:deleteAccount.appleReauthError')
          : t('settings:deleteAccount.genericError'),
      );
    }
  }

  function confirmDeletion(): void {
    Alert.alert(t('settings:deleteAccount.confirmTitle'), t('settings:deleteAccount.confirmBody'), [
      { text: t('common:cancel'), style: 'cancel' },
      {
        text: t('settings:deleteAccount.confirmAction'),
        style: 'destructive',
        onPress: () => void removeAccount(),
      },
    ]);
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
            deleted
              ? t('settings:deleteAccount.deletedSubtitle')
              : t('settings:deleteAccount.subtitle')
          }
          title={
            deleted ? t('settings:deleteAccount.deletedTitle') : t('settings:deleteAccount.title')
          }
        />
        {deleted ? (
          <>
            <Text className="font-sans text-subhead leading-6 text-muted-foreground">
              {t('settings:deleteAccount.deletedBody')}
            </Text>
            <View className="flex-1" />
            <Button
              label={t('settings:deleteAccount.backToSignIn')}
              onPress={() => void finish()}
            />
          </>
        ) : (
          <>
            <Text className="font-sans text-subhead leading-6 text-muted-foreground">
              {t('settings:deleteAccount.intro')}
            </Text>
            <Card className="gap-3 p-4" variant="outlined">
              <View className="flex-row items-center gap-3">
                <Icon3D name="caixa-aberta" size={36} />
                <Text className="min-w-0 flex-1 font-sans-bold text-subhead text-foreground">
                  {t('settings:deleteAccount.subscriptionTitle')}
                </Text>
              </View>
              <Text className="font-sans text-sm leading-5 text-muted-foreground">
                {t('settings:deleteAccount.subscriptionBody')}
              </Text>
              <Button
                label={t('settings:deleteAccount.manageSubscription')}
                size="md"
                variant="secondary"
                onPress={() => void openUrl(STORE_SUBSCRIPTIONS_URL)}
              />
            </Card>
            <FormError message={error} />
            <View className="flex-1" />
            <Button
              label={t('settings:deleteAccount.submit')}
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
