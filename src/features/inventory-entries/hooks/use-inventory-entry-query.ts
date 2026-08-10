import { useQuery } from '@tanstack/react-query';

import {
  entryImagesQueryOptions,
  inventoryEntryPathQueryOptions,
  inventoryEntryQueryOptions,
} from '@/features/inventory-entries/hooks/inventory-entry.query-options';

export function useInventoryEntryQuery(inventoryId: string, entryId: string) {
  return useQuery(inventoryEntryQueryOptions(inventoryId, entryId));
}

export function useInventoryEntryPathQuery(inventoryId: string, entryId: string) {
  return useQuery(inventoryEntryPathQueryOptions(inventoryId, entryId));
}

export function useEntryImagesQuery(inventoryId: string, entryId: string) {
  return useQuery(entryImagesQueryOptions(inventoryId, entryId));
}
