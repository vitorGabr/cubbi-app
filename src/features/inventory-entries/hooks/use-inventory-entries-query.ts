import { useQuery } from '@tanstack/react-query';

import {
  inventoryEntriesQueryOptions,
  inventoryEntrySearchQueryOptions,
} from '@/features/inventory-entries/hooks/inventory-entry.query-options';

export function useInventoryEntriesQuery(inventoryId: string, parentId: string | null) {
  return useQuery(inventoryEntriesQueryOptions(inventoryId, parentId));
}

export function useInventoryEntrySearchQuery(inventoryId: string, query: string) {
  return useQuery(inventoryEntrySearchQueryOptions(inventoryId, query));
}
