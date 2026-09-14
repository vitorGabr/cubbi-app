import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { ProfileContent } from '@/features/users/components/profile-content';
import { useProfile } from '@/features/users/hooks/use-profile';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function ProfileScreen() {
  const profile = useProfile();

  return (
    <Screen background="inset" edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          action={{
            label: profile.updateMutation.isPending ? 'Salvando…' : 'Salvar',
            disabled: !profile.hasChanges || profile.updateMutation.isPending,
            prominent: true,
            onPress: () => void profile.save(),
          }}
          icon="back"
          title="Perfil"
          variant="modal"
        />
        <ProfileContent {...profile} />
      </KeyboardAvoidingView>
    </Screen>
  );
}
