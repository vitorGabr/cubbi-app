import { type PropsWithChildren } from 'react';
import { View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { cn } from '@/shared/lib/cn';

const StyledSafeAreaView = withUniwind(SafeAreaView);

type ScreenProps = PropsWithChildren<{
  className?: string;
  contentClassName?: string;
  edges?: Edge[];
}>;

export function Screen({
  children,
  className,
  contentClassName,
  edges = ['top', 'left', 'right'],
}: ScreenProps) {
  return (
    <StyledSafeAreaView className={cn('flex-1 bg-background', className)} edges={edges}>
      <View className={cn('mx-auto w-full max-w-2xl flex-1 px-6', contentClassName)}>
        {children}
      </View>
    </StyledSafeAreaView>
  );
}
