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
/** Marca sem moldura, verde: para fundo claro (cabeçalho da Home). */
const appMark = {
  [SMALL_TIER]: require('@/assets/images/app-icon-mark-128.webp'),
  512: require('@/assets/images/app-icon-mark-512.webp'),
};
/** Mesma marca na versão clara: para o gradiente escuro (splash). */
const appMarkLight = {
  [SMALL_TIER]: require('@/assets/images/app-icon-mark-light-128.webp'),
  512: require('@/assets/images/app-icon-mark-light-512.webp'),
};

const DENSITY = PixelRatio.get();
const CORNER_RATIO = 0.224;

type AppIconTileProps = {
  size: number;

  framed?: boolean;
  transparent?: boolean;
  inverted?: boolean;
  className?: string;
};

export function AppIconTile({
  size,
  framed = false,
  transparent = false,
  inverted = false,
  className,
}: AppIconTileProps) {
  const showFrame = framed && !transparent;
  const frame = showFrame ? Math.round(size * 0.13) : 0;
  const outer = size + frame * 2;
  const tier = size * DENSITY <= SMALL_TIER ? SMALL_TIER : 512;
  const mark = inverted ? appMarkLight : appMark;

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
        source={transparent ? mark[tier] : appIcon[tier]}
        style={{ width: size, height: size, borderRadius: transparent ? 0 : size * CORNER_RATIO }}
      />
    </View>
  );
}

/**
 * Centragem óptica do logotipo, em unidades de em do Plus Jakarta Sans
 * ExtraBold: a caixa de texto vai de +1.038 (ascent) a -0.222 (descent), mas
 * "cubbi" não tem descendentes — a mancha ocupa de -0.012 a +0.757. Sem
 * `lineHeight` explícito o baseline fica no ascent nas duas plataformas, então
 * o desenho cai abaixo do meio da caixa e um `items-center` desalinha o
 * logotipo do ícone. Descontamos a diferença no render.
 */
const FONT_ASCENT = 1.038;
const FONT_DESCENT = 0.222;
const INK_TOP = 0.757;
const INK_BOTTOM = -0.012;
const BOX_CENTER = (FONT_ASCENT + FONT_DESCENT) / 2;
const INK_CENTER = FONT_ASCENT - (INK_TOP + INK_BOTTOM) / 2;
const OPTICAL_SHIFT = BOX_CENTER - INK_CENTER;

type BrandWordmarkProps = {
  size?: number;
  inverted?: boolean;
  className?: string;
};

export function BrandWordmark({ size = 34, inverted = false, className }: BrandWordmarkProps) {
  return (
    <Text
      className={cn('font-sans-extrabold', inverted ? 'text-white' : 'text-brand', className)}
      style={{
        fontSize: size,
        letterSpacing: -size * 0.035,
        includeFontPadding: false,
        transform: [{ translateY: size * OPTICAL_SHIFT }],
      }}>
      cubbi
    </Text>
  );
}
