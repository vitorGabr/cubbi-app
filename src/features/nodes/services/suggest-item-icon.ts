import { suggestNodeIcon } from '@/features/nodes/services/apis';
import {
  type ItemIconName,
  isItemIconName,
  itemIconOptions,
} from '@/features/nodes/services/item-icon';

export async function suggestItemIcon(title: string): Promise<ItemIconName | null> {
  try {
    const { icon } = await suggestNodeIcon({ title, options: itemIconOptions() });
    return isItemIconName(icon) ? icon : null;
  } catch {
    return null;
  }
}
