import { Stack } from 'expo-router';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRegisterPushDevice } from '@/features/reminders/hooks/use-register-push-device';
import { colors } from '@/shared/design/theme';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  const { status } = useAuthSession();
  useRegisterPushDevice(status === 'authenticated');

  return (
    <Stack initialRouteName="(tabs)" screenOptions={{ headerShown: false }}>
      {/* "Novo item" sobe como modal de tela cheia: tem o X no canto, não o voltar. */}
      <Stack.Screen name="nodes/create" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="nodes/[node-id]/saved" options={{ gestureEnabled: false }} />
      <Stack.Screen
        name="nodes/[node-id]/actions"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
          // Arrastar o sheet além do detent estica o container, não o conteúdo:
          // sem isto o excedente aparece com o cinza padrão do navigator.
          contentStyle: { backgroundColor: colors.card },
        }}
      />
      <Stack.Screen
        name="nodes/[node-id]/reminder"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
          contentStyle: { backgroundColor: colors.card },
        }}
      />
    </Stack>
  );
}
