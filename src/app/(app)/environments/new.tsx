import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { EnvironmentForm } from '@/features/nodes/forms/environment-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function NewEnvironmentScreen() {
  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="grow pb-6"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader subtitle="Um lugar da sua casa para guardar itens." title="Novo ambiente" />
          <EnvironmentForm onSuccess={(node) => router.replace(`/environments/${node.id}`)} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
