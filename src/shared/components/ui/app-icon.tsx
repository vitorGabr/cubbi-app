import type { ColorValue } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { colors } from '@/shared/design/theme';

/**
 * Conjunto de ícones traçados a partir dos mockups (Claude Design):
 * grade 24x24, traço 2px, pontas e junções arredondadas.
 */
export type AppIconName =
  | 'add'
  | 'back'
  | 'bag'
  | 'bed'
  | 'bell'
  | 'camera'
  | 'category'
  | 'check'
  | 'chevron-right'
  | 'clock'
  | 'close'
  | 'delete'
  | 'desk'
  | 'drop'
  | 'edit'
  | 'email'
  | 'eye'
  | 'eye-off'
  | 'folder'
  | 'glasses'
  | 'home'
  | 'inventory'
  | 'item'
  | 'location'
  | 'lock'
  | 'logout'
  | 'more'
  | 'move'
  | 'pan'
  | 'person'
  | 'search'
  | 'settings'
  | 'share'
  | 'sofa';

type AppIconProps = {
  name: AppIconName;
  color?: ColorValue;
  size?: number;
  strokeWidth?: number;
};

type IconRenderer = (stroke: ColorValue, width: number) => React.ReactNode;

const icons: Record<AppIconName, IconRenderer> = {
  add: (c, w) => (
    <>
      <Line
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w + 0.6}
        x1="12"
        x2="12"
        y1="4.5"
        y2="19.5"
      />
      <Line
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w + 0.6}
        x1="4.5"
        x2="19.5"
        y1="12"
        y2="12"
      />
    </>
  ),
  back: (c, w) => (
    <Path
      d="M15 4.5L7.5 12l7.5 7.5"
      stroke={c}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={w}
    />
  ),
  bag: (c, w) => (
    <>
      <Rect height="12" rx="3" stroke={c} strokeWidth={w} width="10" x="7" y="9" />
      <Path d="M10 9V5M14 9V5" stroke={c} strokeLinecap="round" strokeWidth={w} />
    </>
  ),
  bed: (c, w) => (
    <>
      <Path
        d="M3 17v-4a2 2 0 012-2h14a2 2 0 012 2v4"
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w}
      />
      <Path d="M3 17v2M21 17v2M3 17h18" stroke={c} strokeLinecap="round" strokeWidth={w} />
      <Path
        d="M6 11V7h12v4"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
    </>
  ),
  bell: (c, w) => (
    <>
      <Path
        d="M12 4a4 4 0 014 4c0 3 2 4.5 2 4.5H6S8 11 8 8a4 4 0 014-4z"
        stroke={c}
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Path d="M10 17a2 2 0 004 0" stroke={c} strokeLinecap="round" strokeWidth={w} />
    </>
  ),
  camera: (c, w) => (
    <>
      <Rect height="14" rx="3" stroke={c} strokeWidth={w} width="20" x="2" y="7" />
      <Path
        d="M8 7l2-3h4l2 3"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Circle cx="12" cy="14" r="4" stroke={c} strokeWidth={w} />
    </>
  ),
  category: (c, w) => (
    <>
      <Rect height="7.5" rx="2.4" stroke={c} strokeWidth={w} width="7.5" x="3.5" y="3.5" />
      <Rect height="7.5" rx="2.4" stroke={c} strokeWidth={w} width="7.5" x="13" y="3.5" />
      <Rect height="7.5" rx="2.4" stroke={c} strokeWidth={w} width="7.5" x="3.5" y="13" />
      <Rect height="7.5" rx="2.4" stroke={c} strokeWidth={w} width="7.5" x="13" y="13" />
    </>
  ),
  check: (c, w) => (
    <Path
      d="M5 12.5l4.5 4.5L19 7"
      stroke={c}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={w}
    />
  ),
  'chevron-right': (c, w) => (
    <Path
      d="M9 4.5l7.5 7.5L9 19.5"
      stroke={c}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={w}
    />
  ),
  clock: (c, w) => (
    <>
      <Circle cx="12" cy="12" r="8" stroke={c} strokeWidth={w} />
      <Path
        d="M12 7v5l3.5 2.5"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
    </>
  ),
  close: (c, w) => (
    <>
      <Line
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w}
        x1="5.5"
        x2="18.5"
        y1="5.5"
        y2="18.5"
      />
      <Line
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w}
        x1="18.5"
        x2="5.5"
        y1="5.5"
        y2="18.5"
      />
    </>
  ),
  delete: (c, w) => (
    <>
      <Path d="M4 6.5h16" stroke={c} strokeLinecap="round" strokeWidth={w} />
      <Path
        d="M9.5 6.5V4.5h5v2"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Path
        d="M6.5 6.5l.9 12a2 2 0 002 1.9h5.2a2 2 0 002-1.9l.9-12"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Path d="M10 10.5v6M14 10.5v6" stroke={c} strokeLinecap="round" strokeWidth={w} />
    </>
  ),
  desk: (c, w) => (
    <>
      <Rect height="10" rx="1.5" stroke={c} strokeWidth={w} width="15" x="4.5" y="5" />
      <Path d="M2.5 18.5h19" stroke={c} strokeLinecap="round" strokeWidth={w} />
    </>
  ),
  drop: (c, w) => (
    <Path
      d="M12 4s6 6.8 6 11a6 6 0 01-12 0c0-4.2 6-11 6-11z"
      stroke={c}
      strokeLinejoin="round"
      strokeWidth={w}
    />
  ),
  edit: (c, w) => (
    <Path
      d="M4 16.5L15.5 5a2.1 2.1 0 013 3L7 19.5 3.5 20.5 4 16.5z"
      stroke={c}
      strokeLinejoin="round"
      strokeWidth={w}
    />
  ),
  email: (c, w) => (
    <>
      <Rect height="14" rx="2.5" stroke={c} strokeWidth={w} width="19" x="2.5" y="5" />
      <Path
        d="M3.5 7l8.5 6 8.5-6"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
    </>
  ),
  eye: (c, w) => (
    <>
      <Path
        d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Circle cx="12" cy="12" r="3.2" stroke={c} strokeWidth={w} />
    </>
  ),
  'eye-off': (c, w) => (
    <>
      <Path
        d="M9.9 6c.7-.2 1.4-.3 2.1-.3 6 0 9.5 6.3 9.5 6.3s-1 1.8-2.8 3.4M6.4 8.1C3.9 9.8 2.5 12 2.5 12S6 18.3 12 18.3c1.6 0 3-.4 4.2-1"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Path
        d="M9.8 9.8a3.2 3.2 0 004.5 4.5"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Line stroke={c} strokeLinecap="round" strokeWidth={w} x1="4" x2="20" y1="4" y2="20" />
    </>
  ),
  folder: (c, w) => (
    <Path
      d="M3 7a2 2 0 012-2h4l2 2.5h8a2 2 0 012 2V18a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
      stroke={c}
      strokeLinejoin="round"
      strokeWidth={w}
    />
  ),
  glasses: (c, w) => (
    <>
      <Circle cx="7" cy="14" r="3.5" stroke={c} strokeWidth={w} />
      <Circle cx="17" cy="14" r="3.5" stroke={c} strokeWidth={w} />
      <Path
        d="M10.5 14h3M3.5 14l1-4h2M20.5 14l-1-4h-2"
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w}
      />
    </>
  ),
  home: (c, w) => (
    <>
      <Path
        d="M4 9l8-5 8 5v9a2 2 0 01-2 2H6a2 2 0 01-2-2V9z"
        stroke={c}
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Path d="M9 20v-6h6v6" stroke={c} strokeLinejoin="round" strokeWidth={w} />
    </>
  ),
  inventory: (c, w) => (
    <>
      <Rect height="12" rx="2.2" stroke={c} strokeWidth={w} width="17" x="3.5" y="9" />
      <Path
        d="M3.5 9L12 3.5 20.5 9"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
    </>
  ),
  item: (c, w) => (
    <>
      <Path
        d="M3.5 11.8V5a1.5 1.5 0 011.5-1.5h6.8a2 2 0 011.4.6l7 7a2 2 0 010 2.8l-6.8 6.8a2 2 0 01-2.8 0l-7-7a2 2 0 01-.6-1.4z"
        stroke={c}
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Circle cx="8" cy="8" fill={c} r="1.6" />
    </>
  ),
  location: (c, w) => (
    <>
      <Path
        d="M12 21s7-6.3 7-11.5a7 7 0 10-14 0C5 14.7 12 21 12 21z"
        stroke={c}
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Circle cx="12" cy="9.5" r="2.6" stroke={c} strokeWidth={w} />
    </>
  ),
  lock: (c, w) => (
    <>
      <Rect height="10.5" rx="2.5" stroke={c} strokeWidth={w} width="15" x="4.5" y="10" />
      <Path d="M8 10V7.5a4 4 0 018 0V10" stroke={c} strokeLinecap="round" strokeWidth={w} />
    </>
  ),
  logout: (c, w) => (
    <>
      <Path
        d="M14 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4"
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w}
      />
      <Path
        d="M10 8l-4 4 4 4M6 12h9"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
    </>
  ),
  more: (c) => (
    <>
      <Circle cx="5" cy="12" fill={c} r="1.7" />
      <Circle cx="12" cy="12" fill={c} r="1.7" />
      <Circle cx="19" cy="12" fill={c} r="1.7" />
    </>
  ),
  move: (c, w) => (
    <>
      <Path
        d="M3 7a2 2 0 012-2h4l2 2.5h8a2 2 0 012 2V18a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
        stroke={c}
        strokeLinejoin="round"
        strokeWidth={w}
      />
      <Path
        d="M9 14h6m-2.4-2.4L15 14l-2.4 2.4"
        stroke={c}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={w}
      />
    </>
  ),
  pan: (c, w) => (
    <>
      <Circle cx="10" cy="14" r="6" stroke={c} strokeWidth={w} />
      <Path d="M14.5 9.5L21 3" stroke={c} strokeLinecap="round" strokeWidth={w} />
    </>
  ),
  person: (c, w) => (
    <>
      <Circle cx="12" cy="7.6" r="3.8" stroke={c} strokeWidth={w} />
      <Path
        d="M5 20.5c0-3.9 3.1-7 7-7s7 3.1 7 7"
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w}
      />
    </>
  ),
  search: (c, w) => (
    <>
      <Circle cx="10.6" cy="10.6" r="7.1" stroke={c} strokeWidth={w} />
      <Line
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w}
        x1="15.9"
        x2="20.5"
        y1="15.9"
        y2="20.5"
      />
    </>
  ),
  settings: (c, w) => (
    <>
      <Circle cx="12" cy="12" r="3" stroke={c} strokeWidth={w} />
      <Circle cx="12" cy="12" r="8" stroke={c} strokeDasharray="3.5 3.5" strokeWidth={w} />
    </>
  ),
  share: (c, w) => (
    <>
      <Circle cx="9" cy="8" r="3.5" stroke={c} strokeWidth={w} />
      <Path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke={c} strokeLinecap="round" strokeWidth={w} />
      <Path d="M17 8h4M19 6v4" stroke={c} strokeLinecap="round" strokeWidth={w} />
    </>
  ),
  sofa: (c, w) => (
    <>
      <Path
        d="M5 12V9a3 3 0 013-3h8a3 3 0 013 3v3"
        stroke={c}
        strokeLinecap="round"
        strokeWidth={w}
      />
      <Rect height="6" rx="2" stroke={c} strokeWidth={w} width="19" x="2.5" y="12" />
      <Path d="M5 18v2M19 18v2" stroke={c} strokeLinecap="round" strokeWidth={w} />
    </>
  ),
};

/** Valida um nome vindo de fora do app (ex.: `metadata.icon` da API). */
export function isAppIconName(value: unknown): value is AppIconName {
  return typeof value === 'string' && value in icons;
}

export function AppIcon({ name, color = colors.ink, size = 22, strokeWidth = 2 }: AppIconProps) {
  return (
    <Svg fill="none" height={size} viewBox="0 0 24 24" width={size}>
      {icons[name](color, strokeWidth)}
    </Svg>
  );
}
