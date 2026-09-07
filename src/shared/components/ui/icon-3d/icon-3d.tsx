import { Image } from 'expo-image';
import type { ImageProps } from 'expo-image';

import type { Icon3DName, Icon3DVariant } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { icon3DSource } from '@/shared/components/ui/icon-3d/icon-3d.registry';

// Acima deste tamanho em pontos a variante de 256px começa a ficar borrada em telas 3x.
const LARGE_VARIANT_THRESHOLD = 96;

type Icon3DProps = Omit<ImageProps, 'source' | 'style'> & {
  name: Icon3DName;
  size: number;
  /** Força uma variante; por padrão escolhe pelo `size`. */
  variant?: Icon3DVariant;
};

export function Icon3D({ name, size, variant, ...props }: Icon3DProps) {
  const resolvedVariant = variant ?? (size > LARGE_VARIANT_THRESHOLD ? 'large' : 'small');
  return (
    <Image
      accessibilityIgnoresInvertColors
      contentFit="contain"
      source={icon3DSource(name, resolvedVariant)}
      style={{ width: size, height: size }}
      {...props}
    />
  );
}
