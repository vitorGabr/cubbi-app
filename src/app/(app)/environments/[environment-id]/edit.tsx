import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { EnvironmentForm } from '@/features/nodes/forms/environment-form';
import { useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function EditEnvironmentScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const { 'environment-id': environmentId } = useLocalSearchParams<{ 'environment-id': string }>();
  const nodeQuery = useNodeQuery(environmentId);

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="grow pb-6"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader title={t('nodes:environments.editTitle')} />
          {nodeQuery.isLoading ? (
            <LoadingState label={t('nodes:environments.loadingOne')} />
          ) : nodeQuery.isError || !nodeQuery.data ? (
            <ErrorState error={nodeQuery.error} onRetry={() => void nodeQuery.refetch()} />
          ) : (
            <EnvironmentForm node={nodeQuery.data} onSuccess={() => router.back()} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
