import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { ChangePasswordForm } from '@/features/auth/forms/change-password-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

function showSuccess(revokedOtherSessions: boolean): void {
  Alert.alert(
    'Senha alterada',
    revokedOtherSessions
      ? 'Sua senha foi atualizada e os outros dispositivos foram desconectados.'
      : 'Sua senha foi atualizada com sucesso.',
    [{ text: 'OK', onPress: () => router.back() }],
  );
}

export default function ChangePasswordScreen() {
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
          <ScreenHeader subtitle="Use pelo menos 6 caracteres." title="Alterar senha" />
          <ChangePasswordForm onSuccess={showSuccess} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
