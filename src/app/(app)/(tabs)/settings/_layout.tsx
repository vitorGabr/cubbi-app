import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/shared/hooks/use-stack-screen-options';

export default function MoreStackLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
