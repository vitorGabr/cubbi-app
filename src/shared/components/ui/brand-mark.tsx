import { Image } from 'expo-image';
import { PixelRatio, Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

/**
 * O expo-image decodifica assets locais na resolução intrínseca do arquivo, sem
 * reduzir para o tamanho da view. Manter dois tiers evita alocar um bitmap de
 * 512×512 (1 MB) para o logo de 40 dp do cabeçalho.
 */
const SMALL_TIER = 128;

const appIcon = {
  [SMALL_TIER]: require('@/assets/images/app-icon-tile-128.webp'),
  512: require('@/assets/images/app-icon-tile-512.webp'),
};
const transparentAppIcon = {
  [SMALL_TIER]: require('@/assets/images/app-icon-mark-128.webp'),
  512: require('@/assets/images/app-icon-mark-512.webp'),
};

const DENSITY = PixelRatio.get();
const CORNER_RATIO = 0.224;

type AppIconTileProps = {
  size: number;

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
  const tier = size * DENSITY <= SMALL_TIER ? SMALL_TIER : 512;

  return (
    <View
      className={cn(
        'items-center justify-center',
        showFrame && 'bg-card',
        !transparent && 'border border-border-soft',
        className,
      )}
      style={{ width: outer, height: outer, borderRadius: outer * CORNER_RATIO }}>
      <Image
        accessibilityIgnoresInvertColors
        contentFit="contain"
        source={transparent ? transparentAppIcon[tier] : appIcon[tier]}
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
