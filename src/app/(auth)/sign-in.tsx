import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { AppleSignInButton } from '@/features/auth/components/apple-sign-in-button';
import { SocialButton } from '@/features/auth/components/social-button';
import { EmailSignInForm } from '@/features/auth/forms/email-sign-in-form';
import { useSocialSignIn } from '@/features/auth/hooks/use-social-sign-in';
import { FormError } from '@/shared/components/form';
import { AppIconTile } from '@/shared/components/ui/brand-mark';
import { Divider } from '@/shared/components/ui/divider';
import { LegalFooter } from '@/shared/components/ui/legal-footer';
import { Screen } from '@/shared/components/ui/screen';

export default function SignInScreen() {
  const social = useSocialSignIn();

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="grow"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View className="items-center gap-2 pt-11">
            <AppIconTile transparent size={110} />
            <Text className="mt-1.5 text-center font-sans-extrabold text-[28px] leading-8 tracking-[-0.8px] text-foreground">
              Tudo tem um lugar
            </Text>
            <Text className="text-center font-sans text-[15px] text-muted-foreground">
              Entre ou crie sua conta em segundos.
            </Text>
          </View>

          <View className="min-h-8 flex-1" />

          <View className="gap-3">
            <SocialButton
              disabled={social.pending === 'apple'}
              label="Continuar com Google"
              pending={social.pending === 'google'}
              provider="google"
              onPress={social.signInWithGoogle}
            />
            <AppleSignInButton
              disabled={social.pending !== null}
              onPress={social.signInWithApple}
            />
            <FormError message={social.error} />
            <Divider className="py-1.5" label="ou" />
            <EmailSignInForm
              disabled={social.pending !== null}
              onSent={(email) => router.push({ pathname: '/verify-email', params: { email } })}
            />
          </View>

          <View className="pb-3.5 pt-5">
            <LegalFooter />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
