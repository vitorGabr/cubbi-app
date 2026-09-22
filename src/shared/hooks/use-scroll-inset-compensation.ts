import { HeaderHeightContext } from 'expo-router/react-navigation';
import { use } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasNativeHeader } from '@/shared/lib/native-header';

export function useScrollInsetCompensation(): number {
  const headerHeight = use(HeaderHeightContext) ?? 0;
  const { bottom } = useSafeAreaInsets();

  return hasNativeHeader ? headerHeight + bottom : 0;
}
