import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/shared/hooks/use-stack-screen-options';

export default function OnboardingLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack initialRouteName="name" screenOptions={screenOptions}>
      <Stack.Screen name="name" options={{ gestureEnabled: false, headerShown: false }} />
    </Stack>
  );
}
