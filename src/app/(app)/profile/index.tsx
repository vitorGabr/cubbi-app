import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProfileContent } from '@/features/users/components/profile-content';
import { useProfile } from '@/features/users/hooks/use-profile';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function ProfileScreen() {
  const { t } = useTranslation(['settings', 'common']);
  const profile = useProfile();

  return (
    <Screen background="inset" edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          action={{
            label: profile.updateMutation.isPending
              ? t('settings:profile.saving')
              : t('common:save'),
            disabled: !profile.hasChanges || profile.updateMutation.isPending,
            prominent: true,
            onPress: profile.save,
          }}
          icon="back"
          title={t('settings:profile.title')}
          variant="modal"
        />
        <ProfileContent {...profile} />
      </KeyboardAvoidingView>
    </Screen>
  );
}
