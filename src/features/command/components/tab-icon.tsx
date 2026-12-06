import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { withUniwind } from 'uniwind';

export type TabIconName = 'home' | 'share' | 'more';

const TAB_ICON_STROKE = 1.9;

const shapes: Record<TabIconName, ReactNode> = {
  home: <Path d="M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5z" />,
  share: (
    <>
      <Circle cx={9} cy={8} r={3.5} />
      <Path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.7 3 2.4 3.5 5.2" />
    </>
  ),
  more: (
    <>
      <Circle cx={7.5} cy={7.5} r={3} />
      <Circle cx={16.5} cy={7.5} r={3} />
      <Circle cx={7.5} cy={16.5} r={3} />
      <Circle cx={16.5} cy={16.5} r={3} />
    </>
  ),
};

type TabIconBaseProps = {
  name: TabIconName;
  color?: ColorValue;
  size?: number;
};

function TabIconBase({ name, color, size = 24 }: TabIconBaseProps) {
  return (
    <Svg
      fill="none"
      height={size}
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={TAB_ICON_STROKE}
      viewBox="0 0 24 24"
      width={size}>
      {shapes[name]}
    </Svg>
  );
}

export const TabIcon = withUniwind(TabIconBase);
