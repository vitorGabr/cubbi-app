import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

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
            <IconButton accessibilityLabel="Voltar" icon="back" onPress={leave} />
          </View>

          <View className="gap-1.5 pt-6">
            <Text className="font-sans-extrabold text-[28px] leading-9 tracking-[-0.8px] text-foreground">
              Verifique seu e-mail
            </Text>
            <Text className="font-sans text-[15px] leading-5.5 text-muted-foreground">
              Enviamos um link para <Text className="font-sans-bold text-foreground">{email}</Text>.
              Toque nele para entrar direto no app.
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
