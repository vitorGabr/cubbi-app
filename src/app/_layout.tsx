import 'react-native-gesture-handler';
import '@/global.css';

import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppUpdateGate } from '@/features/app-update/components/app-update-gate';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { markWelcomeAsSeen } from '@/features/auth/services/welcome-seen-storage';
import { useRevenueCatSession } from '@/features/subscriptions/hooks/use-revenuecat-session';
import { AppProviders } from '@/shared/components/app-providers';
import { BrandMark } from '@/shared/components/ui/brand-mark';
import { colors } from '@/shared/design/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AppProviders>
      <AppNavigator />
    </AppProviders>
  );
}

function AppNavigator() {
  const { session, status } = useAuthSession();

  useRevenueCatSession(
    status === 'loading'
      ? undefined
      : status === 'authenticated'
        ? (session?.user.id ?? null)
        : null,
  );

  // A sobreposição de marca é exclusiva do boot. O `useSession` volta a `loading`
  // sempre que a sessão é revalidada (logout, por exemplo) e reexibi-la ali
  // pintava um flash azul antes do login.
  const [hasBooted, setHasBooted] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') {
      // Uma sessão existente prova que a apresentação já foi superada, inclusive após atualizar o app.
      markWelcomeAsSeen();
    }

    if (status !== 'loading') {
      setHasBooted(true);
      void SplashScreen.hideAsync();
    }
  }, [status]);

  const isBooting = status === 'loading' && !hasBooted;

  return (
    <>
      <StatusBar style={isBooting ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Protected guard={status === 'unauthenticated'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'authenticated'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
      </Stack>
      {isBooting ? (
        <View className="absolute inset-0 items-center justify-center bg-primary">
          <BrandMark inverted squiggle />
        </View>
      ) : (
        <AppUpdateGate />
      )}
    </>
  );
}
