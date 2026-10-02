import { Stack } from 'expo-router';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRegisterPushDevice } from '@/features/reminders/hooks/use-register-push-device';
import { useStackScreenOptions } from '@/shared/hooks/use-stack-screen-options';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  const { session } = useAuthSession();
  const screenOptions = useStackScreenOptions();
  useRegisterPushDevice(session?.user.id);

  // Modais em tela cheia são apresentados fora do UINavigationController: ou mantêm o header
  // desenhado na própria tela, ou têm um Stack interno com header nativo (ex.: `nodes/create`).
  return (
    <Stack initialRouteName="(tabs)" screenOptions={screenOptions}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="nodes/create"
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
      <Stack.Screen name="assistant" options={{ headerShown: false }} />
      <Stack.Screen
        name="nodes/[node-id]/saved"
        options={{ gestureEnabled: false, headerShown: false }}
      />
      <Stack.Screen
        name="properties"
        options={{
          presentation: 'formSheet',
          headerShown: false,
          sheetAllowedDetents: [0.88],
          sheetCornerRadius: 28,
          sheetGrabberVisible: true,
        }}
      />
      <Stack.Screen
        name="locations"
        options={{
          presentation: 'formSheet',
          headerShown: false,
          sheetAllowedDetents: [0.88],
          sheetCornerRadius: 28,
          sheetGrabberVisible: true,
        }}
      />
      <Stack.Screen
        name="subscription"
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
      <Stack.Screen
        name="photos/camera"
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
      <Stack.Screen
        name="photos/manage"
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
    </Stack>
  );
}
