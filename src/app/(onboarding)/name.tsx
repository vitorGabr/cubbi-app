import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProfileNameForm } from '@/features/auth/forms/profile-name-form';
import { Screen } from '@/shared/components/ui/screen';

export default function OnboardingNameScreen() {
  const { t } = useTranslation(['auth']);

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
          <View className="gap-2 pt-14">
            <Text className="font-sans-bold text-subhead text-primary">
              {t('auth:onboarding.greeting')}
            </Text>
            <Text className="font-sans-extrabold text-5xl leading-8.75 tracking-tightest text-foreground">
              {t('auth:onboarding.title')}
            </Text>
            <Text className="font-sans text-subhead text-muted-foreground">
              {t('auth:onboarding.hint')}
            </Text>
          </View>
          <ProfileNameForm />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
