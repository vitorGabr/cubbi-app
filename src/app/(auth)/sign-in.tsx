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

const LOGO_SIZE = 50;

function SignInIntro() {
  const { t } = useTranslation(['auth']);

  return (
    <View className="gap-5.5 pt-12 pb-10">
      <View className="size-19 items-center justify-center rounded-panel border border-border bg-card">
        <AppIconTile transparent size={LOGO_SIZE} />
      </View>
      <View className="gap-3">
        <Text
          accessibilityRole="header"
          className="font-sans-bold text-7xl leading-11.5 tracking-tightest text-foreground">
          {t('auth:signIn.heroTitle')}
        </Text>
        <Text className="font-sans text-base leading-6 text-muted-foreground">
          {t('auth:signIn.heroSubtitle')}
        </Text>
      </View>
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
          contentContainerClassName="mx-auto w-full max-w-2xl grow px-6"
          contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}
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
            <Divider className="py-1" label={t('auth:signIn.or')} />
            <EmailSignInForm
              disabled={social.pending !== null}
              onSent={(email) => router.push({ pathname: '/verify-email', params: { email } })}
            />
            <Text className="mt-0.5 text-center font-sans text-footnote leading-4.75 text-muted-foreground">
              {t('auth:signIn.passwordless')}
            </Text>
          </View>
          <View className="min-h-8 flex-1" />
          <LegalFooter />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
