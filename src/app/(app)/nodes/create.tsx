import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { ItemForm } from '@/features/nodes/forms/item-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function CreateNodeScreen() {
  // `title` chega da busca sem resultado: o item nasce com o termo digitado.
  const params = useLocalSearchParams<{ parentId?: string; title?: string }>();

  // A tela é um modal nativo: o sheet do provider da raiz nasceria atrás dela, então o
  // "Onde está?" precisa de um provider próprio dentro do modal.
  return (
    <BottomSheetModalProvider>
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="dark" />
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
  );
}
