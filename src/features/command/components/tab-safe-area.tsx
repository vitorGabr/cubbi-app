import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';
import { withUniwind } from 'uniwind';

import { supportsLiquidGlass } from '@/shared/lib/native-header';

const StyledSafeAreaView = withUniwind(SafeAreaView);

const BOTTOM_EDGE = { bottom: true } as const;

export function TabSafeArea({ children }: PropsWithChildren) {
  if (!supportsLiquidGlass) return <View className="flex-1">{children}</View>;

  return (
    <StyledSafeAreaView className="flex-1" edges={BOTTOM_EDGE}>
      {children}
    </StyledSafeAreaView>
  );
}
