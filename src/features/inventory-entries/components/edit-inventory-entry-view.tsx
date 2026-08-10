import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { InventoryEntryForm } from '@/features/inventory-entries/forms/inventory-entry-form';
import { useInventoryEntryQuery } from '@/features/inventory-entries/hooks/use-inventory-entry-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

type EditInventoryEntryViewProps = {
  inventoryId: string;
  entryId: string;
};

export function EditInventoryEntryView({ inventoryId, entryId }: EditInventoryEntryViewProps) {
  const entryQuery = useInventoryEntryQuery(inventoryId, entryId);

  if (entryQuery.isLoading) {
    return (
      <Screen>
        <LoadingState label="Carregando item..." />
      </Screen>
    );
  }

  if (entryQuery.isError || !entryQuery.data) {
    return (
      <Screen>
        <ErrorState error={entryQuery.error} onRetry={() => void entryQuery.refetch()} />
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
          <InventoryEntryForm
            entry={entryQuery.data}
            inventoryId={inventoryId}
            parentId={entryQuery.data.parentId}
            onSuccess={() => router.back()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
