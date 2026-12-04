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
import { View } from 'react-native';

import { AppUpdateGate } from '@/features/app-update/components/app-update-gate';
import { initializeThemePreference } from '@/features/appearance/services/theme-preference';
import { useAuthGate } from '@/features/auth/hooks/use-auth-gate';
import { useClearCacheOnUserChange } from '@/features/auth/hooks/use-clear-cache-on-user-change';
import { isSignedIn } from '@/features/auth/services/auth-phase';
import { useResumePendingInvite } from '@/features/sharing/hooks/use-resume-pending-invite';
import { useRevenueCatSession } from '@/features/subscriptions/hooks/use-revenuecat-session';
import { AnalyticsBridge } from '@/shared/analytics/analytics-bridge';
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
  const navigationTheme = useNavigationTheme();
  const { phase, userId, entryHref } = useAuthGate();
  const isBooting = phase === 'booting';

  useRevenueCatSession(userId);
  useClearCacheOnUserChange(userId);
  useResumePendingInvite(phase === 'signed-in');

  return (
    <View className="flex-1" onLayout={() => void SplashScreen.hideAsync()}>
      <StatusBar style={isBooting ? 'light' : 'auto'} />

      <NavigationBar hidden />
      <ThemeProvider value={navigationTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={phase === 'signed-out'} redirectTo={entryHref}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={phase === 'onboarding'} redirectTo={entryHref}>
            <Stack.Screen name="(onboarding)" />
          </Stack.Protected>
          <Stack.Protected guard={phase === 'signed-in'} redirectTo={entryHref}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
      {isSignedIn(phase) ? <OfflineBanner /> : null}
      {isBooting ? <SplashView /> : <AppUpdateGate />}
      <AnalyticsBridge />
    </View>
  );
}

export default RootLayout;
