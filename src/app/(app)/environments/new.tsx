import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { EnvironmentForm } from '@/features/nodes/forms/environment-form';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function NewEnvironmentScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="grow pb-6"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader
            subtitle={t('nodes:environments.newSubtitle')}
            title={t('nodes:environments.newTitle')}
          />
          <EnvironmentForm onSuccess={(node) => router.replace(`/environments/${node.id}`)} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
