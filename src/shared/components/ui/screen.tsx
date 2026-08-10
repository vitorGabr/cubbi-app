import { type PropsWithChildren } from 'react';
import { View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { classNames } from '@/shared/lib/class-names';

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
    <StyledSafeAreaView className={classNames('flex-1 bg-canvas', className)} edges={edges}>
      <View className={classNames('mx-auto w-full max-w-2xl flex-1 px-6', contentClassName)}>
        {children}
      </View>
    </StyledSafeAreaView>
  );
}
