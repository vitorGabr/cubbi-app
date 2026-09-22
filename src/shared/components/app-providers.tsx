import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { PropsWithChildren } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useQueryPlatformLifecycle } from '@/shared/hooks/use-query-platform-lifecycle';
import { queryClient } from '@/shared/lib/query-client';
import { queryPersistOptions } from '@/shared/lib/query-persister';

const rootStyle = { flex: 1 } as const;

const persistOptions = queryPersistOptions();

export function AppProviders({ children }: PropsWithChildren) {
  useQueryPlatformLifecycle();

  return (
    <GestureHandlerRootView style={rootStyle}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
            {children}
          </PersistQueryClientProvider>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
