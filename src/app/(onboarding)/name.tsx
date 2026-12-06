import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { ProfileNameForm } from '@/features/auth/forms/profile-name-form';
import { registeredPushDevice } from '@/features/reminders/services/registered-push-device';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Screen } from '@/shared/components/ui/screen';

const MASCOT_SIZE = 126;

export default function OnboardingNameScreen() {
  const { t } = useTranslation(['auth', 'common']);
  const { session } = useAuthSession();
  const leave = useSignOut(async () => {
    if (session) await registeredPushDevice.remove(session.user.id);
  });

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
              accessibilityHint={t('auth:onboarding.backHint')}
              accessibilityLabel={t('common:back')}
              icon="back"
              variant="floating"
              onPress={leave}
            />
          </View>
          <View className="mt-5.5 size-33 items-center justify-center rounded-full bg-accent">
            <BibiMascot pose="piscando" size={MASCOT_SIZE} />
          </View>
          <View className="gap-2.5 pt-8">
            <Text className="font-sans-semibold text-subhead text-primary">
              {t('auth:onboarding.greeting')}
            </Text>
            <Text
              accessibilityRole="header"
              className="font-sans-bold text-5xl leading-9 tracking-tight text-foreground">
              {t('auth:onboarding.title')}
            </Text>
          </View>
          <ProfileNameForm />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
