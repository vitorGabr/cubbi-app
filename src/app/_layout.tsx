import '@/global.css';
import 'react-native-gesture-handler';
import '@/shared/lib/sentry';

import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import * as Sentry from '@sentry/react-native';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { ObserveRoot, useObserve } from 'expo-observe';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { AppUpdateGate } from '@/features/app-update/components/app-update-gate';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { markWelcomeAsSeen } from '@/features/auth/services/welcome-seen-storage';
import { useRevenueCatSession } from '@/features/subscriptions/hooks/use-revenuecat-session';
import { AppProviders } from '@/shared/components/app-providers';
import { BrandMark } from '@/shared/components/ui/brand-mark';
import { colors } from '@/shared/design/theme';

void SplashScreen.preventAutoHideAsync();

function RootLayout() {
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
  const { markInteractive } = useObserve();

  useRevenueCatSession(
    status === 'loading'
      ? undefined
      : status === 'authenticated'
        ? (session?.user.id ?? null)
        : null,
  );

  useEffect(() => {
    if (status === 'authenticated') {
      markWelcomeAsSeen();
    }

    if (status !== 'loading') {
      // Fontes e sessão já resolveram; a interação só começa depois de liberar a splash,
      // tanto na entrada autenticada quanto no login ou em um deep link.
      void SplashScreen.hideAsync().then(() => {
        markInteractive();
      });
    }
  }, [status, markInteractive]);

  const isBooting = status === 'loading';

  return (
    <>
      <StatusBar style={isBooting ? 'light' : 'dark'} />
      {/* Botões de navegação do Android escondidos: o plugin cobre o boot nativo, o componente
          reaplica quando o JS assume. */}
      <NavigationBar hidden />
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

export default Sentry.wrap(ObserveRoot.wrap(RootLayout));
