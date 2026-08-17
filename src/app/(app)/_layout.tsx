import { Stack } from 'expo-router';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRegisterPushDevice } from '@/features/reminders/hooks/use-register-push-device';

export default function AppLayout() {
  const { status } = useAuthSession();
  // Único ponto que já está logado e monta uma vez só por sessão.
  useRegisterPushDevice(status === 'authenticated');

  return <Stack screenOptions={{ headerShown: false }} />;
}
