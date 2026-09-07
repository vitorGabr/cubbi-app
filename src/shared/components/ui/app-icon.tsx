import type { ColorValue } from 'react-native';
import AlignLeft from 'lucide-react-native/icons/text-align-start';
import Apple from 'lucide-react-native/icons/apple';
import Bed from 'lucide-react-native/icons/bed';
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark';
import CirclePlus from 'lucide-react-native/icons/circle-plus';
import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import Heart from 'lucide-react-native/icons/heart';
import Star from 'lucide-react-native/icons/star';
import Sun from 'lucide-react-native/icons/sun';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Clock from 'lucide-react-native/icons/clock';
import CookingPot from 'lucide-react-native/icons/cooking-pot';
import Droplet from 'lucide-react-native/icons/droplet';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Zap from 'lucide-react-native/icons/zap';
import ZapOff from 'lucide-react-native/icons/zap-off';
import Folder from 'lucide-react-native/icons/folder';
import FolderInput from 'lucide-react-native/icons/folder-input';
import Glasses from 'lucide-react-native/icons/glasses';
import House from 'lucide-react-native/icons/house';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Lock from 'lucide-react-native/icons/lock';
import LogOut from 'lucide-react-native/icons/log-out';
import Mail from 'lucide-react-native/icons/mail';
import MapPin from 'lucide-react-native/icons/map-pin';
import MapPinOff from 'lucide-react-native/icons/map-pin-off';
import MapPinXInside from 'lucide-react-native/icons/map-pin-x-inside';
import Images from 'lucide-react-native/icons/images';
import Package from 'lucide-react-native/icons/package';
import Pencil from 'lucide-react-native/icons/pencil';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Search from 'lucide-react-native/icons/search';
import ScanLine from 'lucide-react-native/icons/scan-line';
import Settings from 'lucide-react-native/icons/settings';
import ShoppingBag from 'lucide-react-native/icons/shopping-bag';
import Sofa from 'lucide-react-native/icons/sofa';
import SquareArrowOutUpRight from 'lucide-react-native/icons/square-arrow-out-up-right';
import Store from 'lucide-react-native/icons/store';
import Table from 'lucide-react-native/icons/table';
import Tag from 'lucide-react-native/icons/tag';
import Trash2 from 'lucide-react-native/icons/trash';
import User from 'lucide-react-native/icons/user';
import UserPlus from 'lucide-react-native/icons/user-plus';
import X from 'lucide-react-native/icons/x';
import type { LucideIcon } from 'lucide-react-native';

import { colors } from '@/shared/design/theme';

export type AppIconName =
  | 'add'
  | 'add-circle'
  | 'apple'
  | 'back'
  | 'bag'
  | 'bed'
  | 'bell'
  | 'calendar'
  | 'camera'
  | 'category'
  | 'check'
  | 'chevron-down'
  | 'chevron-right'
  | 'clock'
  | 'close'
  | 'delete'
  | 'description'
  | 'desk'
  | 'drop'
  | 'edit'
  | 'email'
  | 'external-link'
  | 'eye'
  | 'eye-off'
  | 'flash'
  | 'flash-off'
  | 'folder'
  | 'glasses'
  | 'gallery'
  | 'heart'
  | 'help'
  | 'home'
  | 'inventory'
  | 'item'
  | 'location'
  | 'location-alert'
  | 'location-off'
  | 'lock'
  | 'logout'
  | 'more'
  | 'more-vertical'
  | 'move'
  | 'pan'
  | 'person'
  | 'refresh'
  | 'restore'
  | 'search'
  | 'scan'
  | 'settings'
  | 'share'
  | 'sofa'
  | 'star'
  | 'store'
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
  apple: Apple,
  back: ChevronLeft,
  bag: ShoppingBag,
  bed: Bed,
  bell: Bell,
  calendar: CalendarDays,
  camera: Camera,
  category: LayoutGrid,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  clock: Clock,
  close: X,
  delete: Trash2,
  description: AlignLeft,
  desk: Table,
  drop: Droplet,
  edit: Pencil,
  email: Mail,
  'external-link': SquareArrowOutUpRight,
  eye: Eye,
  'eye-off': EyeOff,
  flash: Zap,
  'flash-off': ZapOff,
  folder: Folder,
  glasses: Glasses,
  gallery: Images,
  heart: Heart,
  help: CircleQuestionMark,
  home: House,
  inventory: Package,
  item: Tag,
  location: MapPin,
  'location-alert': MapPinXInside,
  'location-off': MapPinOff,
  lock: Lock,
  logout: LogOut,
  more: Ellipsis,
  'more-vertical': EllipsisVertical,
  move: FolderInput,
  pan: CookingPot,
  person: User,
  refresh: RefreshCw,
  restore: RotateCcw,
  search: Search,
  scan: ScanLine,
  settings: Settings,
  share: UserPlus,
  sofa: Sofa,
  star: Star,
  store: Store,
  sun: Sun,
};

export function AppIcon({ name, color, size = 22, strokeWidth = 2 }: AppIconProps) {
  const Icon = icons[name];

  return (
    <Icon color={(color ?? colors.foreground) as string} size={size} strokeWidth={strokeWidth} />
  );
}
