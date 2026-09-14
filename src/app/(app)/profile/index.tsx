import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, Pressable, Text } from 'react-native';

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
          icon="back"
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !profile.hasChanges }}
              disabled={!profile.hasChanges || profile.updateMutation.isPending}
              hitSlop={8}
              onPress={() => void profile.save()}>
              <Text
                className={`font-sans-semibold text-[15px] ${profile.hasChanges ? 'text-primary' : 'text-muted-foreground-3'}`}>
                {profile.updateMutation.isPending ? 'Salvando…' : 'Salvar'}
              </Text>
            </Pressable>
          }
          title="Perfil"
          variant="modal"
        />
        <ProfileContent {...profile} />
      </KeyboardAvoidingView>
    </Screen>
  );
}
