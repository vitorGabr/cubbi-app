import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { EmailCodeVerification } from '@/features/auth/components/email-code-verification';
import { OpenMailAppCard } from '@/features/auth/components/open-mail-app-card';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Screen } from '@/shared/components/ui/screen';

function leave(): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/sign-in');
}

export default function VerifyEmailScreen() {
  const { t } = useTranslation(['auth', 'common']);
  const { email, code } = useLocalSearchParams<{ email?: string; code?: string }>();

  if (!email) {
    return <Redirect href="/sign-in" />;
  }

  return (
    <Screen contentClassName="px-6" edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="grow pb-2"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View className="-ml-2 pt-2">
            <IconButton
              accessibilityLabel={t('common:back')}
              icon="back"
              variant="floating"
              onPress={leave}
            />
          </View>

          <View className="gap-3 pt-8.5">
            <Text
              accessibilityRole="header"
              className="font-sans-bold text-5xl leading-9 tracking-tight text-foreground">
              {t('auth:verifyEmail.title')}
            </Text>
            <Text className="font-sans text-base leading-6 text-muted-foreground">
              {t('auth:verifyEmail.sentLinkBefore')}
              <Text className="font-sans-semibold text-foreground">{email}</Text>
              {t('auth:verifyEmail.sentLinkAfter')}
            </Text>
          </View>

          <View className="pt-6">
            <OpenMailAppCard />
          </View>

          <EmailCodeVerification key={`${email}:${code ?? ''}`} email={email} linkedCode={code} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
