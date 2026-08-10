import { useQuery } from '@tanstack/react-query';

import {
  inventoryEntriesQueryOptions,
  inventoryTreeEntriesQueryOptions,
} from '@/features/inventory-entries/hooks/inventory-entry.query-options';

export function useInventoryEntriesQuery(inventoryId: string, parentId: string | null) {
  return useQuery(inventoryEntriesQueryOptions(inventoryId, parentId));
}

export function useInventoryTreeEntriesQuery(inventoryId: string, enabled = true) {
  return useQuery(inventoryTreeEntriesQueryOptions(inventoryId, enabled));
}
