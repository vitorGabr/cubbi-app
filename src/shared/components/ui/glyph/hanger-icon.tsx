import Svg, { Path } from 'react-native-svg';

import type { GlyphIconProps } from '@/shared/components/ui/glyph/glyph.types';

export function HangerIcon({ color, size = 24, strokeWidth = 2 }: GlyphIconProps) {
  return (
    <Svg
      fill="none"
      height={size}
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
      viewBox="0 0 24 24"
      width={size}>
      <Path d="M12 6a2 2 0 1 1 2 2c-1 0-2 .7-2 1.6V10l8.5 6.2a1 1 0 0 1-.6 1.8H4.1a1 1 0 0 1-.6-1.8L12 10" />
    </Svg>
  );
}
