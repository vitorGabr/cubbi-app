import { Stack } from 'expo-router';

import { useColors } from '@/shared/design/use-colors';

export default function AuthLayout() {
  const colors = useColors();

  return (
    <Stack
      initialRouteName="welcome"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
