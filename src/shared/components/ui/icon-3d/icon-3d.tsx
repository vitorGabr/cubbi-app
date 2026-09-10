import type { ImageProps } from 'expo-image';
import { Image } from 'expo-image';

import type { Icon3DName, Icon3DVariant } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { icon3DSource } from '@/shared/components/ui/icon-3d/icon-3d.registry';

const LARGE_VARIANT_THRESHOLD = 96;

type Icon3DProps = Omit<ImageProps, 'source'> & {
  name: Icon3DName;
  size: number;
  variant?: Icon3DVariant;
};

export function Icon3D({ name, size, variant, style, ...props }: Icon3DProps) {
  const resolvedVariant = variant ?? (size > LARGE_VARIANT_THRESHOLD ? 'large' : 'small');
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
