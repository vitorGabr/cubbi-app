import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { NodeForm } from '@/features/nodes/forms/node-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function CreateNodeScreen() {
  const params = useLocalSearchParams<{ parentId: string }>();
  const parentId = params.parentId;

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
          <NodeForm parentId={parentId} onSuccess={(node) => router.replace(`/nodes/${node.id}`)} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
