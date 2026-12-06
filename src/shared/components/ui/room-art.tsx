import type { ImageProps } from 'expo-image';
import { Image } from 'expo-image';
import { PixelRatio } from 'react-native';

import { pickAssetTier } from '@/shared/lib/asset-tier';

const TIERS = [384, 768] as const;

type RoomArtTier = (typeof TIERS)[number];

const registry = {
  quarto: {
    384: require('@/assets/rooms/384/quarto.webp'),
    768: require('@/assets/rooms/768/quarto.webp'),
  },
  cozinha: {
    384: require('@/assets/rooms/384/cozinha.webp'),
    768: require('@/assets/rooms/768/cozinha.webp'),
  },
  sala: {
    384: require('@/assets/rooms/384/sala.webp'),
    768: require('@/assets/rooms/768/sala.webp'),
  },
  garagem: {
    384: require('@/assets/rooms/384/garagem.webp'),
    768: require('@/assets/rooms/768/garagem.webp'),
  },
  escritorio: {
    384: require('@/assets/rooms/384/escritorio.webp'),
    768: require('@/assets/rooms/768/escritorio.webp'),
  },
  closet: {
    384: require('@/assets/rooms/384/closet.webp'),
    768: require('@/assets/rooms/768/closet.webp'),
  },
  gaveta: {
    384: require('@/assets/rooms/384/gaveta.webp'),
    768: require('@/assets/rooms/768/gaveta.webp'),
  },
} satisfies Record<string, Record<RoomArtTier, number>>;

export type RoomArtName = keyof typeof registry;

const DENSITY = PixelRatio.get();

type RoomArtProps = Omit<ImageProps, 'source'> & {
  name: RoomArtName;
  width: number;
  height: number;
};

export function RoomArt({ name, width, height, style, ...props }: RoomArtProps) {
  return (
    <Image
      accessibilityIgnoresInvertColors
      contentFit="contain"
      source={registry[name][pickAssetTier(TIERS, width * DENSITY)]}
      {...props}
      style={[{ width, height }, style]}
    />
  );
}
