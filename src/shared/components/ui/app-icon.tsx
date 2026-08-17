import type { ColorValue } from 'react-native';
import {
  AlignLeft,
  Bed,
  Bell,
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
  Images,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ScanLine,
  Settings,
  ShoppingBag,
  Sofa,
  Table,
  Tag,
  Trash2,
  User,
  UserPlus,
  X,
  type LucideIcon,
} from 'lucide-react-native';

import { colors } from '@/shared/design/theme';

/** Os ícones vêm do lucide; os nomes abaixo são os apelidos usados no app. */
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
  | 'description'
  | 'desk'
  | 'drop'
  | 'edit'
  | 'email'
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
  | 'location-off'
  | 'lock'
  | 'logout'
  | 'more'
  | 'move'
  | 'pan'
  | 'person'
  | 'restore'
  | 'search'
  | 'scan'
  | 'settings'
  | 'share'
  | 'sofa';

type AppIconProps = {
  name: AppIconName;
  color?: ColorValue;
  size?: number;
  strokeWidth?: number;
};

const icons: Record<AppIconName, LucideIcon> = {
  add: Plus,
  back: ChevronLeft,
  bag: ShoppingBag,
  bed: Bed,
  bell: Bell,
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
  'location-off': MapPinOff,
  lock: Lock,
  logout: LogOut,
  more: Ellipsis,
  move: FolderInput,
  pan: CookingPot,
  person: User,
  restore: RotateCcw,
  search: Search,
  scan: ScanLine,
  settings: Settings,
  share: UserPlus,
  sofa: Sofa,
};

export function AppIcon({
  name,
  color = colors.foreground,
  size = 22,
  strokeWidth = 2,
}: AppIconProps) {
  const Icon = icons[name];

  return <Icon color={color as string} size={size} strokeWidth={strokeWidth} />;
}
