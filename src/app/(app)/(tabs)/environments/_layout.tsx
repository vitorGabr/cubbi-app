import { Stack } from 'expo-router';

import { useStackScreenOptions } from '@/shared/hooks/use-stack-screen-options';

export default function EnvironmentsStackLayout() {
  const screenOptions = useStackScreenOptions();

  return <Stack screenOptions={screenOptions} />;
}
