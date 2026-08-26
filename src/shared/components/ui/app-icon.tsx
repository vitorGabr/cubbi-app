import { useIconColor } from 'panelui-native';
import type { ColorValue } from 'react-native';
import {
  AlignLeft,
  Apple,
  Bed,
  Bell,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CookingPot,
  Droplet,
  Ellipsis,
  Eye,
  EyeOff,
  Zap,
  ZapOff,
  Folder,
  FolderInput,
  Glasses,
  House,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MapPinOff,
  MapPinXInside,
  Images,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ScanLine,
  Settings,
  ShoppingBag,
  Sofa,
  SquareArrowOutUpRight,
  Store,
  Table,
  Tag,
  Trash2,
  User,
  UserPlus,
  X,
  type LucideIcon,
} from 'lucide-react-native';

import { colors } from '@/shared/design/theme';

export type AppIconName =
  | 'add'
  | 'apple'
  | 'back'
  | 'bag'
  | 'bed'
  | 'bell'
  | 'calendar'
  | 'camera'
  | 'category'
  | 'check'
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
  | 'home'
  | 'inventory'
  | 'item'
  | 'location'
  | 'location-alert'
  | 'location-off'
  | 'lock'
  | 'logout'
  | 'more'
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
  | 'store';

type AppIconProps = {
  name: AppIconName;
  color?: ColorValue;
  size?: number;
  strokeWidth?: number;
};

const icons: Record<AppIconName, LucideIcon> = {
  add: Plus,
  apple: Apple,
  back: ChevronLeft,
  bag: ShoppingBag,
  bed: Bed,
  bell: Bell,
  calendar: CalendarDays,
  camera: Camera,
  category: LayoutGrid,
  check: Check,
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
  home: House,
  inventory: Package,
  item: Tag,
  location: MapPin,
  'location-alert': MapPinXInside,
  'location-off': MapPinOff,
  lock: Lock,
  logout: LogOut,
  more: Ellipsis,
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
  store: Store,
};

export function AppIcon({ name, color, size = 22, strokeWidth = 2 }: AppIconProps) {
  const Icon = icons[name];
  const inherited = useIconColor();

  return (
    <Icon
      color={(color ?? inherited ?? colors.foreground) as string}
      size={size}
      strokeWidth={strokeWidth}
    />
  );
}
