import { queryOptions } from '@tanstack/react-query';

import { getInventories } from '@/features/inventories/services/apis';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';

/** Inventários são nodes raiz, então a lista mora no mesmo cache dos nodes. */
export function inventoriesQueryOptions() {
  return queryOptions({
    queryKey: nodeKeys.roots(),
    queryFn: getInventories,
  });
}
