import type { ComponentProps } from 'react';
import { PixelRatio } from 'react-native';

import { AppImage } from '@/shared/components/ui/app-image';

/**
 * Ícones em imagem desenhados no Figma: as três abas, a engrenagem do cabeçalho
 * e a lupa da busca. Gerados por `bun run icons:nav`.
 *
 * O expo-image decodifica assets locais na resolução intrínseca do arquivo, sem
 * reduzir para o tamanho da view, então cada ícone tem dois tiers: o menor cobre
 * até 42 dp em telas @3x.
 */
const TIERS = [128, 256] as const;

type NavIconTier = (typeof TIERS)[number];

const registry = {
  home: {
    128: require('@/assets/nav/128/home.webp'),
    256: require('@/assets/nav/256/home.webp'),
  },
  add: {
    128: require('@/assets/nav/128/add.webp'),
    256: require('@/assets/nav/256/add.webp'),
  },
  more: {
    128: require('@/assets/nav/128/more.webp'),
    256: require('@/assets/nav/256/more.webp'),
  },
  gear: {
    128: require('@/assets/nav/128/gear.webp'),
    256: require('@/assets/nav/256/gear.webp'),
  },
  search: {
    128: require('@/assets/nav/128/search.webp'),
    256: require('@/assets/nav/256/search.webp'),
  },
} satisfies Record<string, Record<NavIconTier, number>>;

export type NavIconName = keyof typeof registry;

const DENSITY = PixelRatio.get();

type NavIconProps = Omit<ComponentProps<typeof AppImage>, 'source'> & {
  name: NavIconName;
  size: number;
};

export function NavIcon({ name, size, style, ...props }: NavIconProps) {
  const tier: NavIconTier = size * DENSITY <= TIERS[0] ? TIERS[0] : TIERS[1];

  return (
    <AppImage
      accessibilityIgnoresInvertColors
      contentFit="contain"
      source={registry[name][tier]}
      {...props}
      style={[{ width: size, height: size }, style]}
    />
  );
}
