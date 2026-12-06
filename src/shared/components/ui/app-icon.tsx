import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Camera from 'lucide-react-native/icons/camera';
import ChartColumn from 'lucide-react-native/icons/chart-column';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark';
import Clock from 'lucide-react-native/icons/clock';
import CloudOff from 'lucide-react-native/icons/cloud-off';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import Folder from 'lucide-react-native/icons/folder';
import House from 'lucide-react-native/icons/house';
import Images from 'lucide-react-native/icons/images';
import Lock from 'lucide-react-native/icons/lock';
import LogOut from 'lucide-react-native/icons/log-out';
import Mail from 'lucide-react-native/icons/mail';
import MapPin from 'lucide-react-native/icons/map-pin';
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
import Box from 'lucide-react-native/icons/box';
import Copy from 'lucide-react-native/icons/copy';
import Hash from 'lucide-react-native/icons/hash';
import List from 'lucide-react-native/icons/list';
import Minus from 'lucide-react-native/icons/minus';
import CircleDollarSign from 'lucide-react-native/icons/circle-dollar-sign';
import Palette from 'lucide-react-native/icons/palette';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Sofa from 'lucide-react-native/icons/sofa';
import SquarePen from 'lucide-react-native/icons/square-pen';
import Star from 'lucide-react-native/icons/star';
import Tag from 'lucide-react-native/icons/tag';
import Type from 'lucide-react-native/icons/type';
import ToggleLeft from 'lucide-react-native/icons/toggle-left';
import Weight from 'lucide-react-native/icons/weight';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import Mic from 'lucide-react-native/icons/mic';
import Square from 'lucide-react-native/icons/square';
import Users from 'lucide-react-native/icons/users';
import UserPlus from 'lucide-react-native/icons/user-plus';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import Move from 'lucide-react-native/icons/move';
import Share2 from 'lucide-react-native/icons/share-2';
import Crown from 'lucide-react-native/icons/crown';
import Globe from 'lucide-react-native/icons/globe';
import type { LucideIcon } from 'lucide-react-native';
import { withUniwind } from 'uniwind';

export type AppIconName =
  | 'add'
  | 'alert'
  | 'arrow-up'
  | 'back'
  | 'bell'
  | 'calendar'
  | 'camera'
  | 'chart'
  | 'check'
  | 'chevron-down'
  | 'chevron-right'
  | 'clock'
  | 'close'
  | 'cloud-off'
  | 'delete'
  | 'device'
  | 'edit'
  | 'email'
  | 'flash'
  | 'flash-off'
  | 'flip-camera'
  | 'folder'
  | 'gallery'
  | 'help'
  | 'home'
  | 'location'
  | 'lock'
  | 'logout'
  | 'more'
  | 'moon'
  | 'more-vertical'
  | 'new-chat'
  | 'person'
  | 'refresh'
  | 'restore'
  | 'search'
  | 'settings'
  | 'sun'
  | 'box'
  | 'copy'
  | 'hash'
  | 'list'
  | 'minus'
  | 'money'
  | 'palette'
  | 'shield'
  | 'sofa'
  | 'sparkles'
  | 'star'
  | 'tag'
  | 'text'
  | 'toggle'
  | 'weight'
  | 'wifi-off'
  | 'mic'
  | 'stop'
  | 'users'
  | 'user-plus'
  | 'swap'
  | 'move'
  | 'share'
  | 'crown'
  | 'globe';

type AppIconProps = {
  name: AppIconName;
  color?: ColorValue;
  size?: number;
  strokeWidth?: number;
};

const icons: Record<AppIconName, LucideIcon> = {
  add: Plus,
  alert: CircleAlert,
  'arrow-up': ArrowUp,
  back: ChevronLeft,
  bell: Bell,
  calendar: CalendarDays,
  camera: Camera,
  chart: ChartColumn,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  clock: Clock,
  close: X,
  'cloud-off': CloudOff,
  delete: Trash2,
  device: Smartphone,
  edit: Pencil,
  email: Mail,
  flash: Zap,
  'flash-off': ZapOff,
  'flip-camera': SwitchCamera,
  folder: Folder,
  gallery: Images,
  help: CircleQuestionMark,
  home: House,
  location: MapPin,
  lock: Lock,
  logout: LogOut,
  more: Ellipsis,
  moon: Moon,
  'more-vertical': EllipsisVertical,
  'new-chat': SquarePen,
  person: User,
  refresh: RefreshCw,
  restore: RotateCcw,
  search: Search,
  settings: Settings,
  sun: Sun,
  box: Box,
  copy: Copy,
  hash: Hash,
  list: List,
  minus: Minus,
  money: CircleDollarSign,
  palette: Palette,
  shield: ShieldCheck,
  sofa: Sofa,
  sparkles: Sparkles,
  star: Star,
  tag: Tag,
  text: Type,
  toggle: ToggleLeft,
  weight: Weight,
  'wifi-off': WifiOff,
  mic: Mic,
  stop: Square,
  users: Users,
  'user-plus': UserPlus,
  swap: ArrowLeftRight,
  move: Move,
  share: Share2,
  crown: Crown,
  globe: Globe,
};

function AppIconBase({ name, color, size = 22, strokeWidth = 1.8 }: AppIconProps) {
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
