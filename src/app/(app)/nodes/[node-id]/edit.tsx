import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { ItemForm } from '@/features/nodes/forms/item-form';
import { useNodeImagesQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function EditNodeScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();
  const nodeQuery = useNodeQuery(nodeId);
  const imagesQuery = useNodeImagesQuery(nodeId);

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader title="Editar item" variant="modal" />
        {nodeQuery.isLoading || imagesQuery.isLoading ? (
          <LoadingState label="Carregando item..." />
        ) : nodeQuery.isError || imagesQuery.isError || !nodeQuery.data || !imagesQuery.data ? (
          <ErrorState
            error={nodeQuery.error ?? imagesQuery.error}
            onRetry={() => void Promise.all([nodeQuery.refetch(), imagesQuery.refetch()])}
          />
        ) : (
          <ScrollView
            contentContainerClassName="grow pb-6 pt-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <ItemForm
              images={imagesQuery.data}
              node={nodeQuery.data}
              submitLabel="Salvar alterações"
              onSuccess={(_, { photoFailed }) => {
                if (photoFailed) {
                  Alert.alert('Alterações salvas sem a foto', 'Tente trocar a foto novamente.');
                }
                router.back();
              }}
            />
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}
