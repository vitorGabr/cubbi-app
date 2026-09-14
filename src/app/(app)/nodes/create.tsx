import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { ItemWizard } from '@/features/nodes/forms/item-wizard/item-wizard';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { Screen } from '@/shared/components/ui/screen';

export default function CreateNodeScreen() {
  const params = useLocalSearchParams<{ parentId?: string; title?: string }>();

  return (
    <ModalScreenProviders>
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="auto" />
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ItemWizard
            initialParentId={params.parentId}
            initialTitle={params.title}
            onClose={() => router.back()}
            onSuccess={(node) => router.replace(`/nodes/${node.id}/saved`)}
          />
        </KeyboardAvoidingView>
      </Screen>
    </ModalScreenProviders>
  );
}
