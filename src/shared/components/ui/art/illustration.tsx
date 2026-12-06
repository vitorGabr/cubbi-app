import type { ComponentProps } from 'react';
import { PixelRatio } from 'react-native';

import type { EnvironmentArtName, IllustrationName } from '@/shared/components/ui/art/art.catalog';
import { artVariantFor } from '@/shared/components/ui/art/art.catalog';
import {
  environmentArtSources,
  illustrationSources,
} from '@/shared/components/ui/art/art.registry';
import { AppImage } from '@/shared/components/ui/app-image';

const DENSITY = PixelRatio.get();

type ArtImageProps = Omit<ComponentProps<typeof AppImage>, 'source'>;

type IllustrationProps = ArtImageProps & {
  name: IllustrationName;
  size: number;
};

export function Illustration({ name, size, style, ...props }: IllustrationProps) {
  return (
    <AppImage
      accessibilityIgnoresInvertColors
      accessible={false}
      contentFit="contain"
      source={illustrationSources[name][artVariantFor(size, DENSITY)]}
      {...props}
      style={[{ width: size, height: size }, style]}
    />
  );
}

type EnvironmentArtProps = ArtImageProps & {
  name: EnvironmentArtName;
  width: number;
  height: number;
};

export function EnvironmentArt({ name, width, height, style, ...props }: EnvironmentArtProps) {
  return (
    <AppImage
      accessibilityIgnoresInvertColors
      accessible={false}
      contentFit="contain"
      source={environmentArtSources[name][artVariantFor(Math.max(width, height), DENSITY)]}
      {...props}
      style={[{ width, height }, style]}
    />
  );
}
