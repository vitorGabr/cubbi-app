import { HeaderHeightContext } from 'expo-router/react-navigation';
import { type PropsWithChildren, use } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasNativeHeader } from '@/shared/lib/native-header';

export function CenteredInView({ children }: PropsWithChildren) {
  const headerHeight = use(HeaderHeightContext) ?? 0;
  const { bottom } = useSafeAreaInsets();
  const scrollInset = hasNativeHeader ? headerHeight + bottom : 0;

  return (
    <View className="flex-1" style={{ paddingBottom: scrollInset }}>
      {children}
    </View>
  );
}
