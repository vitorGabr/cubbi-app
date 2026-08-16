import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { PostHogProvider } from 'posthog-react-native';
import { type PropsWithChildren, useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { queryClient } from '@/shared/lib/query-client';

const StyledGestureHandlerRootView = withUniwind(GestureHandlerRootView);

export function AppProviders({ children }: PropsWithChildren) {
  useQueryPlatformLifecycle();

  return (
    <StyledGestureHandlerRootView className="flex-1">
      <PostHogProvider
        apiKey="phc_tnB2bEmM2M45iS4dAmNkegEJ25m6oBffzKYyGp8vL2mn"
        options={{
          host: 'https://us.i.posthog.com',
        }}>
        <SafeAreaProvider>
          <BottomSheetModalProvider>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
          </BottomSheetModalProvider>
        </SafeAreaProvider>
      </PostHogProvider>
    </StyledGestureHandlerRootView>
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
