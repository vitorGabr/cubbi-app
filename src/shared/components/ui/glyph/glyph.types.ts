import type { ComponentType } from 'react';

export type GlyphIconProps = {
  color?: string;
  size?: number;
  strokeWidth?: number;
};

export type GlyphIcon = ComponentType<GlyphIconProps>;
