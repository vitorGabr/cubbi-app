import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { PanelUIProvider } from 'panelui-native/provider';
import { type PropsWithChildren, useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from '@/shared/lib/query-client';

export function AppProviders({ children }: PropsWithChildren) {
  useQueryPlatformLifecycle();

  return (
    <SafeAreaProvider>
      <PanelUIProvider>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </PanelUIProvider>
    </SafeAreaProvider>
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
