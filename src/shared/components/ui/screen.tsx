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
  /** `inset` é o cinza das telas de lista (Mais, Perfil); o padrão é branco. */
  background?: 'default' | 'inset';
}>;

export function Screen({
  children,
  className,
  contentClassName,
  edges = ['top', 'left', 'right'],
  background = 'default',
}: ScreenProps) {
  return (
    <StyledSafeAreaView
      className={cn('flex-1', background === 'inset' ? 'bg-inset' : 'bg-background', className)}
      edges={edges}>
      <View className={cn('mx-auto w-full max-w-2xl flex-1 px-5', contentClassName)}>
        {children}
      </View>
    </StyledSafeAreaView>
  );
}
