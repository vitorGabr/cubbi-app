import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { InviteCodeForm } from '@/features/sharing/components/invite-code-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function InviteCodeScreen() {
  const { t } = useTranslation('invites');

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1">
        <ScrollView
          contentContainerClassName="gap-6 pb-6"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader subtitle={t('code.description')} title={t('code.title')} />
          <InviteCodeForm onSubmit={(code) => router.push(`/invites/${code}`)} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
