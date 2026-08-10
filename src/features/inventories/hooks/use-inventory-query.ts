import { useQuery } from '@tanstack/react-query';

import { inventoryQueryOptions } from '@/features/inventories/hooks/inventory.query-options';

export function useInventoryQuery(inventoryId: string) {
  return useQuery(inventoryQueryOptions(inventoryId));
}
