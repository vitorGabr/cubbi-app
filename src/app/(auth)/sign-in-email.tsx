import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { LegalFooter } from '@/shared/components/ui/legal-footer';
import { SignInForm } from '@/features/auth/forms/sign-in-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function SignInEmailScreen() {
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="grow pb-4"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader subtitle="Use o e-mail e a senha da sua conta." title="Entrar" />
          <SignInForm />
        </ScrollView>
        <LegalFooter />
      </KeyboardAvoidingView>
    </Screen>
  );
}
