import { useEffect } from 'react';
import { Animated } from 'react-native';
import { withUniwind } from 'uniwind';

import { classNames } from '@/shared/lib/class-names';

const AnimatedView = withUniwind(Animated.View);

const DIM_OPACITY = 0.55;

// Um único valor animado compartilhado por todos os blocos: mantém a pulsação
// em sincronia e evita um timer por bloco em telas com dezenas de skeletons.
const pulse = new Animated.Value(DIM_OPACITY);
let mountedCount = 0;
let loop: Animated.CompositeAnimation | undefined;

function useSkeletonPulse(): Animated.Value {
  useEffect(() => {
    mountedCount += 1;

    if (mountedCount === 1) {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: DIM_OPACITY, duration: 650, useNativeDriver: true }),
        ]),
      );
      loop.start();
    }

    return () => {
      mountedCount -= 1;

      if (mountedCount === 0) {
        loop?.stop();
        loop = undefined;
        pulse.setValue(DIM_OPACITY);
      }
    };
  }, []);

  return pulse;
}

type SkeletonProps = {
  className?: string;
};

/**
 * Bloco de carregamento pulsante. Dimensões e raio vêm por `className` — não há
 * raio padrão porque utilitários concorrentes (`rounded-*`) não são resolvidos
 * pela ordem da string.
 */
export function Skeleton({ className }: SkeletonProps) {
  const opacity = useSkeletonPulse();

  return (
    <AnimatedView
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={classNames('bg-surface-muted', className)}
      style={{ opacity }}
    />
  );
}
