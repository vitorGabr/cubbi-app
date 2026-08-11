import type { ColorValue } from 'react-native';
import {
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
  Folder,
  FolderInput,
  Glasses,
  House,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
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

/**
 * Os ícones vêm do lucide; os nomes abaixo são os apelidos usados no app
 * (também aceitos em `metadata.icon` vindo da API).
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
  | 'restore'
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
  desk: Table,
  drop: Droplet,
  edit: Pencil,
  email: Mail,
  eye: Eye,
  'eye-off': EyeOff,
  folder: Folder,
  glasses: Glasses,
  home: House,
  inventory: Package,
  item: Tag,
  location: MapPin,
  lock: Lock,
  logout: LogOut,
  more: Ellipsis,
  move: FolderInput,
  pan: CookingPot,
  person: User,
  restore: RotateCcw,
  search: Search,
  settings: Settings,
  share: UserPlus,
  sofa: Sofa,
};

/** Valida um nome vindo de fora do app (ex.: `metadata.icon` da API). */
export function isAppIconName(value: unknown): value is AppIconName {
  return typeof value === 'string' && value in icons;
}

export function AppIcon({ name, color = colors.ink, size = 22, strokeWidth = 2 }: AppIconProps) {
  const Icon = icons[name];

  return <Icon color={color as string} size={size} strokeWidth={strokeWidth} />;
}
