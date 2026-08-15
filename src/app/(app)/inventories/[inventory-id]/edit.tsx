import { router, useLocalSearchParams } from 'expo-router';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { InventoryForm } from '@/features/inventories/forms/inventory-form';
import { useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { useTrashNodeMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function EditInventoryScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string }>();
  const inventoryId = params['inventory-id'];
  const inventoryQuery = useNodeQuery(inventoryId);
  // Inventário é node raiz: excluir usa `DELETE /nodes/:nodeId` (lixeira).
  const trashMutation = useTrashNodeMutation(inventoryId, null);

  if (inventoryQuery.isLoading) {
    return (
      <Screen>
        <LoadingState label="Carregando inventário..." />
      </Screen>
    );
  }

  if (inventoryQuery.isError || !inventoryQuery.data) {
    return (
      <Screen>
        <ErrorState error={inventoryQuery.error} onRetry={() => void inventoryQuery.refetch()} />
      </Screen>
    );
  }

  function confirmTrash(): void {
    Alert.alert(
      'Mover inventário para a lixeira?',
      'Tudo o que está guardado dentro vai junto. Você pode restaurar depois.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Mover',
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync()
              .then(() => router.replace('/inventories'))
              .catch((error: unknown) =>
                Alert.alert('Não foi possível excluir', getApiErrorMessage(error)),
              );
          },
        },
      ],
    );
  }

  return (
    <Screen contentClassName="px-0">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="px-6">
          <ScreenHeader title="Editar inventário" />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-5 px-6 pb-8 pt-4">
          <InventoryForm inventory={inventoryQuery.data} onSuccess={() => router.back()} />
          <Button
            icon="delete"
            label="Excluir inventário"
            pending={trashMutation.isPending}
            variant="danger"
            onPress={confirmTrash}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
