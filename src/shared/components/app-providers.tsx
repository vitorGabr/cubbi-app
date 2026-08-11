import { queryClient } from '@/shared/lib/query-client';
import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { PostHogProvider } from 'posthog-react-native';
import { type PropsWithChildren, useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export function AppProviders({ children }: PropsWithChildren) {
  useQueryPlatformLifecycle();

  return (
    <PostHogProvider
      apiKey="phc_tnB2bEmM2M45iS4dAmNkegEJ25m6oBffzKYyGp8vL2mn"
      options={{
        host: 'https://us.i.posthog.com',
      }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </SafeAreaProvider>
    </PostHogProvider>
  );
}

function useQueryPlatformLifecycle(): void {
  useEffect(() => {
    function updateFocus(status: AppStateStatus): void {
      focusManager.setFocused(status === 'active');
    }

    const appStateSubscription = AppState.addEventListener('change', updateFocus);
    const networkSubscription = Network.addNetworkStateListener((state) => {
      onlineManager.setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    });

    void Network.getNetworkStateAsync().then((state) => {
      onlineManager.setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    });

    return () => {
      appStateSubscription.remove();
      networkSubscription.remove();
    };
  }, []);
}
