import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

const appIcon = require('@/assets/images/icon.png');

// Proporção de canto do ícone do iOS (≈ 22,4% do lado), para o tile parecer o ícone real.
const CORNER_RATIO = 0.224;

type AppIconTileProps = {
  size: number;
  /** Moldura branca ao redor (splash). */
  framed?: boolean;
  className?: string;
};

export function AppIconTile({ size, framed = false, className }: AppIconTileProps) {
  const frame = framed ? Math.round(size * 0.13) : 0;
  const outer = size + frame * 2;

  return (
    <View
      className={cn('items-center justify-center', framed && 'bg-white', className)}
      style={{ width: outer, height: outer, borderRadius: outer * CORNER_RATIO }}>
      <Image
        accessibilityIgnoresInvertColors
        source={appIcon}
        style={{ width: size, height: size, borderRadius: size * CORNER_RATIO }}
      />
    </View>
  );
}

type BrandWordmarkProps = {
  size?: number;
  inverted?: boolean;
  className?: string;
};

export function BrandWordmark({ size = 34, inverted = false, className }: BrandWordmarkProps) {
  return (
    <Text
      className={cn('font-sans-extrabold', inverted ? 'text-white' : 'text-brand', className)}
      style={{ fontSize: size, lineHeight: size * 1.1, letterSpacing: -size * 0.035 }}>
      Onde Tá
    </Text>
  );
}
