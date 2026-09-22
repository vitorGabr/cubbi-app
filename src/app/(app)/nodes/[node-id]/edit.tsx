import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { ItemForm } from '@/features/nodes/forms/item-form';
import { useNodeImagesQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function EditNodeScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();
  const nodeQuery = useNodeQuery(nodeId);
  const imagesQuery = useNodeImagesQuery(nodeId);

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader title={t('nodes:items.editTitle')} variant="modal" />
        {nodeQuery.isLoading || imagesQuery.isLoading ? (
          <LoadingState label={t('nodes:items.loadingOne')} />
        ) : nodeQuery.isError || imagesQuery.isError || !nodeQuery.data || !imagesQuery.data ? (
          <ErrorState
            error={nodeQuery.error ?? imagesQuery.error}
            onRetry={() => void Promise.all([nodeQuery.refetch(), imagesQuery.refetch()])}
          />
        ) : (
          <ScrollView
            contentContainerClassName="grow pb-6 pt-1"
            contentInsetAdjustmentBehavior="automatic"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <ItemForm
              images={imagesQuery.data}
              node={nodeQuery.data}
              onSuccess={() => router.back()}
            />
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}
