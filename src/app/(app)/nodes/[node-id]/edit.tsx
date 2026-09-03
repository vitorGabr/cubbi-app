import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { NodeForm } from '@/features/nodes/forms/node-form';
import { useNodeImagesQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function EditNodeScreen() {
  const params = useLocalSearchParams<{ 'node-id': string }>();
  const nodeId = params['node-id'];
  const nodeQuery = useNodeQuery(nodeId);
  const imagesQuery = useNodeImagesQuery(nodeId);

  if (nodeQuery.isLoading || imagesQuery.isLoading) {
    return (
      <Screen>
        <LoadingState label="Carregando item..." />
      </Screen>
    );
  }

  if (nodeQuery.isError || imagesQuery.isError || !nodeQuery.data || !imagesQuery.data) {
    return (
      <Screen>
        <ErrorState
          error={nodeQuery.error ?? imagesQuery.error}
          onRetry={() => void Promise.all([nodeQuery.refetch(), imagesQuery.refetch()])}
        />
      </Screen>
    );
  }

  return (
    <Screen contentClassName="px-0">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="px-6">
          <ScreenHeader title="Editar item" />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow px-6 pb-8 pt-4">
          <NodeForm
            images={imagesQuery.data}
            node={nodeQuery.data}
            parentId={nodeQuery.data.parentId ?? ''}
            onSuccess={() => router.back()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
