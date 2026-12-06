import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

import type { GlyphName, Tint } from '@/shared/components/ui/glyph/glyph.catalog';
import { glyphTintFor } from '@/shared/components/ui/glyph/glyph.catalog';
import { glyphIcons } from '@/shared/components/ui/glyph/glyph.registry';
import { tintAccentClass, tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';

const GLYPH_STROKE = 1.7;
const TILE_ICON_RATIO = 0.46;
const TILE_RADIUS_RATIO = 0.3;

type GlyphBaseProps = {
  name: GlyphName;
  color?: string;
  size?: number;
  strokeWidth?: number;
};

function GlyphBase({ name, color, size = 24, strokeWidth = GLYPH_STROKE }: GlyphBaseProps) {
  const Icon = glyphIcons[name];
  return <Icon color={color} size={size} strokeWidth={strokeWidth} />;
}

const StyledGlyph = withUniwind(GlyphBase);

type GlyphProps = Omit<ComponentProps<typeof StyledGlyph>, 'color'> & {
  tint?: Tint;
};

export function Glyph({ name, tint, colorClassName, ...props }: GlyphProps) {
  return (
    <StyledGlyph
      colorClassName={colorClassName ?? tintAccentClass[tint ?? glyphTintFor(name)]}
      name={name}
      {...props}
    />
  );
}

type GlyphTileProps = {
  name: GlyphName;
  size: number;
  tint?: Tint;
  round?: boolean;
  className?: string;
};

export function GlyphTile({ name, size, tint, round = false, className }: GlyphTileProps) {
  const resolvedTint = tint ?? glyphTintFor(name);

  return (
    <View
      accessible={false}
      className={cn('items-center justify-center', tintBackgroundClass[resolvedTint], className)}
      style={{
        width: size,
        height: size,
        borderRadius: round ? size / 2 : Math.round(size * TILE_RADIUS_RATIO),
      }}>
      <Glyph name={name} size={Math.round(size * TILE_ICON_RATIO)} tint={resolvedTint} />
    </View>
  );
}
