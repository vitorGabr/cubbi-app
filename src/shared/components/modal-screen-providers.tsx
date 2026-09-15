import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import type { PropsWithChildren } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const rootStyle = { flex: 1 } as const;

/**
 * Rotas com `presentation: 'fullScreenModal'` são montadas fora da hierarquia nativa do app. Sem
 * estes provedores as margens seguras chegam zeradas (o topo fica atrás da status bar) e os
 * gestos e sheets não respondem dentro do modal.
 */
export function ModalScreenProviders({ children }: PropsWithChildren) {
  return (
    <GestureHandlerRootView style={rootStyle}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
