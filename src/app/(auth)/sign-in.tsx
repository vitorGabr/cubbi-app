import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppleSignInButton } from '@/features/auth/components/apple-sign-in-button';
import { SocialButton } from '@/features/auth/components/social-button';
import { EmailSignInForm } from '@/features/auth/forms/email-sign-in-form';
import { useSocialSignIn } from '@/features/auth/hooks/use-social-sign-in';
import { FormError } from '@/shared/components/form';
import { AppIconTile } from '@/shared/components/ui/brand-mark';
import { Divider } from '@/shared/components/ui/divider';
import { LegalFooter } from '@/shared/components/ui/legal-footer';

function SignInIntro() {
  const { t } = useTranslation(['auth']);

  return (
    <View className="flex-1 justify-center gap-2.5 px-2 py-10">
      <AppIconTile transparent size={56} className="-m-1.75" />
      <Text className="mt-4 font-sans-extrabold text-6xl leading-9.25 tracking-tightest text-foreground">
        {t('auth:signIn.heroTitle')}
      </Text>
      <Text className="font-sans text-subhead leading-5.5 text-muted-foreground">
        {t('auth:signIn.heroSubtitle')}
      </Text>
    </View>
  );
}

export default function SignInScreen() {
  const { t } = useTranslation(['auth']);
  const social = useSocialSignIn();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          bounces={false}
          contentContainerClassName="mx-auto w-full max-w-2xl grow px-5"
          contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 10 }}
          keyboardShouldPersistTaps="handled"
          overScrollMode="never"
          showsVerticalScrollIndicator={false}>
          <SignInIntro />
          <View className="gap-3">
            <SocialButton
              disabled={social.pending === 'apple'}
              label={t('auth:signIn.continueWithGoogle')}
              pending={social.pending === 'google'}
              provider="google"
              onPress={social.signInWithGoogle}
            />
            <AppleSignInButton
              disabled={social.pending === 'google'}
              pending={social.pending === 'apple'}
              onPress={social.signInWithApple}
            />
            <FormError message={social.error} />
            <Divider className="py-1.5" label={t('auth:signIn.or')} />
            <EmailSignInForm
              disabled={social.pending !== null}
              onSent={(email) => router.push({ pathname: '/verify-email', params: { email } })}
            />
            <View className="px-3 pt-1">
              <LegalFooter />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
