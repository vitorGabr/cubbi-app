import { Stack } from 'expo-router';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRegisterPushDevice } from '@/features/reminders/hooks/use-register-push-device';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  const { session } = useAuthSession();
  useRegisterPushDevice(session?.user.id);

  return (
    <Stack initialRouteName="(tabs)" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="nodes/create" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="nodes/[node-id]/saved" options={{ gestureEnabled: false }} />
      <Stack.Screen name="subscription" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="photos/camera" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="photos/manage" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}
