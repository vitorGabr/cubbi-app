import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ItemWizard } from '@/features/nodes/forms/item-wizard/item-wizard';
import { Screen } from '@/shared/components/ui/screen';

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
              <ItemWizard
                initialParentId={params.parentId}
                initialTitle={params.title}
                onClose={() => router.back()}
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
            </KeyboardAvoidingView>
          </Screen>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
