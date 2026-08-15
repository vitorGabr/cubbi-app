import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { InventoryForm } from '@/features/inventories/forms/inventory-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function CreateInventoryScreen() {
  return (
    <Screen contentClassName="px-0">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="px-6">
          <ScreenHeader title="Novo inventário" />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow px-6 pb-8 pt-4">
          <InventoryForm
            onSuccess={(inventory) => router.replace(`/inventories/${inventory.id}`)}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
