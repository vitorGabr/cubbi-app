import type { ImageProps } from 'expo-image';
import { Image } from 'expo-image';
import { PixelRatio } from 'react-native';

import type { Icon3DName, Icon3DVariant } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { ICON_3D_VARIANTS } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { icon3DSource } from '@/shared/components/ui/icon-3d/icon-3d.registry';

const DENSITY = PixelRatio.get();
const LARGEST_VARIANT = ICON_3D_VARIANTS[ICON_3D_VARIANTS.length - 1];

type Icon3DProps = Omit<ImageProps, 'source'> & {
  name: Icon3DName;
  size: number;
  variant?: Icon3DVariant;
};

export function Icon3D({ name, size, variant, style, ...props }: Icon3DProps) {
  const required = size * DENSITY;
  const resolvedVariant =
    variant ?? ICON_3D_VARIANTS.find((candidate) => candidate >= required) ?? LARGEST_VARIANT;

  return (
    <Image
      accessibilityIgnoresInvertColors
      contentFit="contain"
      source={icon3DSource(name, resolvedVariant)}
      {...props}
      style={[{ width: size, height: size }, style]}
    />
  );
}
