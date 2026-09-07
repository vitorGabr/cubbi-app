import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

const appIcon = require('@/assets/images/app-icon-3d-ui.png');
const transparentAppIcon = require('@/assets/images/splash-icon.png');

// Proporção de canto do ícone do iOS (≈ 22,4% do lado), para o tile parecer o ícone real.
const CORNER_RATIO = 0.224;

type AppIconTileProps = {
  size: number;
  /** Moldura branca ao redor (splash). */
  framed?: boolean;
  transparent?: boolean;
  className?: string;
};

export function AppIconTile({
  size,
  framed = false,
  transparent = false,
  className,
}: AppIconTileProps) {
  const showFrame = framed && !transparent;
  const frame = showFrame ? Math.round(size * 0.13) : 0;
  const outer = size + frame * 2;

  return (
    <View
      className={cn('items-center justify-center', showFrame && 'bg-white', className)}
      style={{ width: outer, height: outer, borderRadius: outer * CORNER_RATIO }}>
      <Image
        accessibilityIgnoresInvertColors
        contentFit="contain"
        source={transparent ? transparentAppIcon : appIcon}
        style={{ width: size, height: size, borderRadius: transparent ? 0 : size * CORNER_RATIO }}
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
