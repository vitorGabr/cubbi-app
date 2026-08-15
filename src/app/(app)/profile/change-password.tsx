import { router } from 'expo-router';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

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
    <Screen contentClassName="px-0">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="px-6">
          <ScreenHeader title="Trocar senha" />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow px-6 pb-8 pt-4">
          <ChangePasswordForm onSuccess={showSuccess} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
