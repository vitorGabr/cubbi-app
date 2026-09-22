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
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="grow"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View className="pt-4">
            <IconButton accessibilityLabel={t('common:back')} icon="back" onPress={leave} />
          </View>

          <View className="gap-1.5 pt-6">
            <Text className="font-sans-extrabold text-4xl leading-9 tracking-tighter text-foreground">
              {t('auth:verifyEmail.title')}
            </Text>
            <Text className="font-sans text-subhead leading-5.5 text-muted-foreground">
              {t('auth:verifyEmail.sentLinkBefore')}
              <Text className="font-sans-bold text-foreground">{email}</Text>
              {t('auth:verifyEmail.sentLinkAfter')}
            </Text>
          </View>

          <View className="pt-7">
            <OpenMailAppCard />
          </View>

          <EmailCodeVerification key={`${email}:${code ?? ''}`} email={email} linkedCode={code} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
