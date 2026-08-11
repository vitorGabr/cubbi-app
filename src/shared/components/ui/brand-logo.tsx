import Svg, { Circle, Line, Path } from 'react-native-svg';

import { colors } from '@/shared/design/theme';

type BrandLogoProps = {
  color?: string;
  dotColor?: string;
  size?: number;
};

/** Lupa com alfinete de mapa — glifo da marca, exatamente como nos mockups. */
export function BrandLogo({
  color = colors.primary,
  dotColor = colors.primaryForeground,
  size = 56,
}: BrandLogoProps) {
  return (
    <Svg fill="none" height={size} viewBox="0 0 56 56" width={size}>
      <Circle cx="24" cy="24" r="15" stroke={color} strokeWidth="5" />
      <Line stroke={color} strokeLinecap="round" strokeWidth="6" x1="36" x2="47" y1="36" y2="47" />
      <Path
        d="M24 15.5c-4.1 0-7.4 3.1-7.4 7.1 0 4.9 7.4 10.9 7.4 10.9s7.4-6 7.4-10.9c0-4-3.3-7.1-7.4-7.1z"
        fill={color}
      />
      <Circle cx="24" cy="22.8" fill={dotColor} r="2.7" />
    </Svg>
  );
}

/** Rabisco decorativo sob a marca (tela de boas-vindas). */
export function BrandSquiggle({
  color = 'rgba(255,255,255,0.7)',
  width = 120,
}: {
  color?: string;
  width?: number;
}) {
  return (
    <Svg fill="none" height={(width / 120) * 10} viewBox="0 0 120 10" width={width}>
      <Path
        d="M3 6c10-5 18 5 30 0s18 5 30 0 18 5 30 0 14 3 24 0"
        stroke={color}
        strokeLinecap="round"
        strokeWidth="3"
      />
    </Svg>
  );
}
