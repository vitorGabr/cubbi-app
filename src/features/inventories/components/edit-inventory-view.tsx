import { router } from 'expo-router';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { InventoryForm } from '@/features/inventories/forms/inventory-form';
import { useDeleteInventoryMutation } from '@/features/inventories/hooks/use-delete-inventory-mutation';
import { useInventoryQuery } from '@/features/inventories/hooks/use-inventory-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function EditInventoryView({ inventoryId }: { inventoryId: string }) {
  const inventoryQuery = useInventoryQuery(inventoryId);
  const deleteMutation = useDeleteInventoryMutation();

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

  function confirmDelete(): void {
    Alert.alert(
      'Excluir inventário?',
      'Esta ação só será concluída se o inventário estiver vazio.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            void deleteMutation
              .mutateAsync(inventoryId)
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
            pending={deleteMutation.isPending}
            variant="danger"
            onPress={confirmDelete}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
