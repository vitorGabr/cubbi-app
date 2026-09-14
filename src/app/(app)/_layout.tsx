import { Stack } from 'expo-router';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRegisterPushDevice } from '@/features/reminders/hooks/use-register-push-device';
import { useColors } from '@/shared/design/use-colors';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  const { session } = useAuthSession();
  const colors = useColors();
  useRegisterPushDevice(session?.user.id);

  return (
    <Stack
      initialRouteName="(tabs)"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="nodes/create" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="nodes/[node-id]/saved" options={{ gestureEnabled: false }} />
      <Stack.Screen name="subscription" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="photos/camera" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="photos/manage" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}
