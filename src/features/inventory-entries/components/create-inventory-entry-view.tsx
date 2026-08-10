import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { InventoryEntryForm } from '@/features/inventory-entries/forms/inventory-entry-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

type CreateInventoryEntryViewProps = {
  inventoryId: string;
  parentId: string | null;
};

export function CreateInventoryEntryView({ inventoryId, parentId }: CreateInventoryEntryViewProps) {
  return (
    <Screen contentClassName="px-0">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="px-6">
          <ScreenHeader title="Adicionar item" />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow px-6 pb-8 pt-4">
          <InventoryEntryForm
            inventoryId={inventoryId}
            parentId={parentId}
            onSuccess={(entry) => router.replace(`/inventories/${inventoryId}/entries/${entry.id}`)}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
