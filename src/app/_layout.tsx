import '@/global.css';
import 'react-native-gesture-handler';

import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { AppUpdateGate } from '@/features/app-update/components/app-update-gate';
import { initializeThemePreference } from '@/features/appearance/services/theme-preference';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { needsProfileOnboarding } from '@/features/auth/services/profile-onboarding';
import { useClearCacheOnUserChange } from '@/features/auth/hooks/use-clear-cache-on-user-change';
import { markWelcomeAsSeen } from '@/features/auth/services/welcome-seen-storage';
import { useRevenueCatSession } from '@/features/subscriptions/hooks/use-revenuecat-session';
import { AppProviders } from '@/shared/components/app-providers';
import { OfflineBanner } from '@/shared/components/feedback/offline-banner';
import { SplashView } from '@/shared/components/ui/splash-view';
import { useNavigationTheme } from '@/shared/hooks/use-navigation-theme';
import { initializeLocale } from '@/shared/i18n/locale-runtime';

void SplashScreen.preventAutoHideAsync();
initializeThemePreference();
initializeLocale();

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
  const backgroundColor = useCSSVariable('--color-background') as string;
  const navigationTheme = useNavigationTheme();
  const { session, status } = useAuthSession();
  const userId =
    status === 'loading'
      ? undefined
      : status === 'authenticated'
        ? (session?.user.id ?? null)
        : null;

  useRevenueCatSession(userId);
  useClearCacheOnUserChange(userId);

  useEffect(() => {
    if (status === 'authenticated') {
      markWelcomeAsSeen();
    }

    if (status !== 'loading') {
      void SplashScreen.hideAsync();
    }
  }, [status]);

  const isBooting = status === 'loading';
  const isAuthenticated = status === 'authenticated';
  const isOnboarding = isAuthenticated && needsProfileOnboarding(session);

  return (
    <View className="flex-1" onLayout={() => void SplashScreen.hideAsync()}>
      <StatusBar style={isBooting ? 'light' : 'auto'} />

      <NavigationBar hidden />
      <ThemeProvider value={navigationTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor },
          }}>
          <Stack.Protected guard={status === 'unauthenticated'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={isOnboarding}>
            <Stack.Screen name="(onboarding)" />
          </Stack.Protected>
          <Stack.Protected guard={isAuthenticated && !isOnboarding}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
      {isAuthenticated ? <OfflineBanner /> : null}
      {isBooting ? <SplashView /> : <AppUpdateGate />}
    </View>
  );
}

export default RootLayout;
