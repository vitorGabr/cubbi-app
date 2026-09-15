import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CirclePlus from 'lucide-react-native/icons/circle-plus';
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark';
import Clock from 'lucide-react-native/icons/clock';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Folder from 'lucide-react-native/icons/folder';
import House from 'lucide-react-native/icons/house';
import Images from 'lucide-react-native/icons/images';
import Lock from 'lucide-react-native/icons/lock';
import LogOut from 'lucide-react-native/icons/log-out';
import Mail from 'lucide-react-native/icons/mail';
import MapPin from 'lucide-react-native/icons/map-pin';
import MapPinXInside from 'lucide-react-native/icons/map-pin-x-inside';
import Moon from 'lucide-react-native/icons/moon';
import Pencil from 'lucide-react-native/icons/pencil';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Search from 'lucide-react-native/icons/search';
import Settings from 'lucide-react-native/icons/settings';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Sun from 'lucide-react-native/icons/sun';
import SwitchCamera from 'lucide-react-native/icons/switch-camera';
import Trash2 from 'lucide-react-native/icons/trash';
import User from 'lucide-react-native/icons/user';
import X from 'lucide-react-native/icons/x';
import Zap from 'lucide-react-native/icons/zap';
import ZapOff from 'lucide-react-native/icons/zap-off';
import type { LucideIcon } from 'lucide-react-native';
import { withUniwind } from 'uniwind';

export type AppIconName =
  | 'add'
  | 'add-circle'
  | 'back'
  | 'bell'
  | 'calendar'
  | 'camera'
  | 'check'
  | 'chevron-down'
  | 'chevron-right'
  | 'clock'
  | 'close'
  | 'delete'
  | 'device'
  | 'edit'
  | 'email'
  | 'eye'
  | 'eye-off'
  | 'flash'
  | 'flash-off'
  | 'flip-camera'
  | 'folder'
  | 'gallery'
  | 'help'
  | 'home'
  | 'location'
  | 'location-alert'
  | 'lock'
  | 'logout'
  | 'more'
  | 'moon'
  | 'more-vertical'
  | 'person'
  | 'refresh'
  | 'restore'
  | 'search'
  | 'settings'
  | 'sun';

type AppIconProps = {
  name: AppIconName;
  color?: ColorValue;
  size?: number;
  strokeWidth?: number;
};

const icons: Record<AppIconName, LucideIcon> = {
  add: Plus,
  'add-circle': CirclePlus,
  back: ChevronLeft,
  bell: Bell,
  calendar: CalendarDays,
  camera: Camera,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  clock: Clock,
  close: X,
  delete: Trash2,
  device: Smartphone,
  edit: Pencil,
  email: Mail,
  eye: Eye,
  'eye-off': EyeOff,
  flash: Zap,
  'flash-off': ZapOff,
  'flip-camera': SwitchCamera,
  folder: Folder,
  gallery: Images,
  help: CircleQuestionMark,
  home: House,
  location: MapPin,
  'location-alert': MapPinXInside,
  lock: Lock,
  logout: LogOut,
  more: Ellipsis,
  moon: Moon,
  'more-vertical': EllipsisVertical,
  person: User,
  refresh: RefreshCw,
  restore: RotateCcw,
  search: Search,
  settings: Settings,
  sun: Sun,
};

function AppIconBase({ name, color, size = 22, strokeWidth = 2 }: AppIconProps) {
  const Icon = icons[name];

  return <Icon color={color as string} size={size} strokeWidth={strokeWidth} />;
}

const StyledAppIcon = withUniwind(AppIconBase);

type StyledAppIconProps = ComponentProps<typeof StyledAppIcon>;

/**
 * Prefer `colorClassName="accent-*"` so the icon follows the active theme.
 * A raw `color` still wins when provided.
 */
export function AppIcon({ colorClassName, color, ...props }: StyledAppIconProps) {
  return (
    <StyledAppIcon
      color={color}
      colorClassName={color === undefined ? (colorClassName ?? 'accent-foreground') : undefined}
      {...props}
    />
  );
}
