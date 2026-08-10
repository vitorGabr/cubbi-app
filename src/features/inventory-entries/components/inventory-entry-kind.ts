import type { AppIconName } from '@/shared/components/ui/app-icon';
import type { InventoryEntryKind } from '@/features/inventory-entries/types/inventory-entry.types';

export const inventoryEntryKindLabels: Record<InventoryEntryKind, string> = {
  item: 'Item',
  location: 'Cômodo',
  folder: 'Pasta',
};

export const inventoryEntryKindIcons: Record<InventoryEntryKind, AppIconName> = {
  item: 'item',
  location: 'location',
  folder: 'folder',
};
