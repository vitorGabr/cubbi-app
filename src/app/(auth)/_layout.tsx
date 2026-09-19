import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/shared/hooks/use-stack-screen-options';

export default function AuthLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack initialRouteName="welcome" screenOptions={screenOptions}>
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="verify-email" options={{ headerShown: false }} />
    </Stack>
  );
}
