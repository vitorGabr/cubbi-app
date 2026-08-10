import { queryOptions } from '@tanstack/react-query';

import { inventoryKeys } from '@/features/inventories/hooks/inventory.keys';
import { getInventories, getInventory } from '@/features/inventories/services/inventory.service';

export function inventoriesQueryOptions() {
  return queryOptions({
    queryKey: inventoryKeys.list(),
    queryFn: getInventories,
  });
}

export function inventoryQueryOptions(inventoryId: string) {
  return queryOptions({
    queryKey: inventoryKeys.detail(inventoryId),
    queryFn: () => getInventory(inventoryId),
    enabled: inventoryId.length > 0,
  });
}
