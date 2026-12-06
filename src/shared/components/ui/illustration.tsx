import type { ImageProps } from 'expo-image';
import { Image } from 'expo-image';
import { PixelRatio } from 'react-native';

import { pickAssetTier } from '@/shared/lib/asset-tier';

const TIERS = [384, 768] as const;

type IllustrationTier = (typeof TIERS)[number];

const registry = {
  'caixa-vazia': {
    384: require('@/assets/illustrations/384/caixa-vazia.webp'),
    768: require('@/assets/illustrations/768/caixa-vazia.webp'),
  },
  'nada-encontrado': {
    384: require('@/assets/illustrations/384/nada-encontrado.webp'),
    768: require('@/assets/illustrations/768/nada-encontrado.webp'),
  },
  'sem-internet': {
    384: require('@/assets/illustrations/384/sem-internet.webp'),
    768: require('@/assets/illustrations/768/sem-internet.webp'),
  },
} satisfies Record<string, Record<IllustrationTier, number>>;

export type IllustrationName = keyof typeof registry;

const DENSITY = PixelRatio.get();

type IllustrationProps = Omit<ImageProps, 'source'> & {
  name: IllustrationName;
  size: number;
};

export function Illustration({ name, size, style, ...props }: IllustrationProps) {
  return (
    <Image
      accessibilityIgnoresInvertColors
      contentFit="contain"
      source={registry[name][pickAssetTier(TIERS, size * DENSITY)]}
      {...props}
      style={[{ width: size, height: size }, style]}
    />
  );
}
