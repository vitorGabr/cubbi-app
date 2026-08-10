import { useQuery } from '@tanstack/react-query';

import { inventoriesQueryOptions } from '@/features/inventories/hooks/inventory.query-options';

export function useInventoriesQuery() {
  return useQuery(inventoriesQueryOptions());
}
