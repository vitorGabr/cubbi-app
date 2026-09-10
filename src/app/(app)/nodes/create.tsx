import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ItemForm } from '@/features/nodes/forms/item-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function CreateNodeScreen() {
  const params = useLocalSearchParams<{ parentId?: string; title?: string }>();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <Screen edges={['top', 'left', 'right', 'bottom']}>
            <StatusBar style="auto" />
            <KeyboardAvoidingView
              className="flex-1"
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
              <ScreenHeader title="Novo item" variant="modal" />
              <ScrollView
                contentContainerClassName="grow pb-6 pt-1"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                <ItemForm
                  initialParentId={params.parentId}
                  initialTitle={params.title}
                  onSuccess={(node, { photoFailed }) => {
                    if (photoFailed) {
                      Alert.alert(
                        'Item salvo sem a foto',
                        'Você pode adicionar a foto depois, editando o item.',
                      );
                    }
                    router.replace(`/nodes/${node.id}/saved`);
                  }}
                />
              </ScrollView>
            </KeyboardAvoidingView>
          </Screen>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
