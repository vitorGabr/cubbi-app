import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { useScrollInsetCompensation } from '@/shared/hooks/use-scroll-inset-compensation';

export function CenteredInView({ children }: PropsWithChildren) {
  const compensation = useScrollInsetCompensation();

  return (
    <View className="flex-1" style={{ paddingBottom: compensation }}>
      {children}
    </View>
  );
}
