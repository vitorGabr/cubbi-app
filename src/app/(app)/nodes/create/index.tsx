import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { ItemWizard } from '@/features/nodes/forms/item-wizard/item-wizard';
import { Screen } from '@/shared/components/ui/screen';

export default function CreateNodeScreen() {
  const params = useLocalSearchParams<{ parentId?: string; title?: string }>();
  // O header nativo é opaco aqui, então a tela começa abaixo dele e o KeyboardAvoidingView (que
  // mede a posição relativa ao pai) precisa descontar a altura do header.
  const headerHeight = useHeaderHeight();

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={headerHeight}>
        <ItemWizard
          initialParentId={params.parentId}
          initialTitle={params.title}
          onClose={() => router.back()}
          onSuccess={(node) => router.replace(`/nodes/${node.id}/saved`)}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
