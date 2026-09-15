import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { LegalFooter } from '@/shared/components/ui/legal-footer';
import { SignUpForm } from '@/features/auth/forms/sign-up-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function SignUpScreen() {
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
          <ScreenHeader subtitle="Leva menos de um minuto." title="Criar conta" />
          <SignUpForm />
        </ScrollView>
        <LegalFooter action="Ao criar a conta" />
      </KeyboardAvoidingView>
    </Screen>
  );
}
