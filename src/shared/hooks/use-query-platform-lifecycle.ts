import { focusManager, onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { queryPersister } from '@/shared/lib/query-persister';

export function useQueryPlatformLifecycle(): void {
  useEffect(() => {
    function handleAppStateChange(status: AppStateStatus): void {
      focusManager.setFocused(status === 'active');

      if (status !== 'active') {
        queryPersister.flush();
      }
    }

    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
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
