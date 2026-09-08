import { Stack } from 'expo-router';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRegisterPushDevice } from '@/features/reminders/hooks/use-register-push-device';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  const { status } = useAuthSession();
  useRegisterPushDevice(status === 'authenticated');

  return (
    <Stack initialRouteName="(tabs)" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="nodes/create" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="nodes/[node-id]/saved" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
