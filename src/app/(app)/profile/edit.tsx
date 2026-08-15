import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { EditUserForm } from '@/features/auth/forms/edit-user-form';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function EditUserScreen() {
  const { session } = useAuthSession();

  return (
    <Screen contentClassName="px-0">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="px-6">
          <ScreenHeader title="Editar perfil" />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow px-6 pb-8 pt-4">
          <EditUserForm currentName={session?.user.name ?? ''} onSuccess={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
