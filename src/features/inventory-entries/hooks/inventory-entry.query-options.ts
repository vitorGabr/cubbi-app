import { queryOptions } from '@tanstack/react-query';

import { inventoryEntryKeys } from '@/features/inventory-entries/hooks/inventory-entry.keys';
import {
  getEntryImages,
  getInventoryEntries,
  getInventoryEntry,
  getInventoryEntryPath,
  searchInventoryEntries,
} from '@/features/inventory-entries/services/inventory-entry.service';

export function inventoryEntriesQueryOptions(inventoryId: string, parentId: string | null) {
  return queryOptions({
    queryKey: inventoryEntryKeys.children(inventoryId, parentId),
    queryFn: () => getInventoryEntries(inventoryId, parentId),
    enabled: inventoryId.length > 0,
  });
}

export function inventoryEntrySearchQueryOptions(inventoryId: string, query: string) {
  return queryOptions({
    queryKey: inventoryEntryKeys.search(inventoryId, query),
    queryFn: () => searchInventoryEntries(inventoryId, query),
    // `q` tem mínimo de 1 caractere no servidor; abaixo disso nem chamamos.
    enabled: inventoryId.length > 0 && query.length > 0,
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  });
}

export function inventoryEntryQueryOptions(inventoryId: string, entryId: string) {
  return queryOptions({
    queryKey: inventoryEntryKeys.detail(inventoryId, entryId),
    queryFn: () => getInventoryEntry(inventoryId, entryId),
    enabled: inventoryId.length > 0 && entryId.length > 0,
  });
}

export function inventoryEntryPathQueryOptions(inventoryId: string, entryId: string) {
  return queryOptions({
    queryKey: inventoryEntryKeys.path(inventoryId, entryId),
    queryFn: () => getInventoryEntryPath(inventoryId, entryId),
    enabled: inventoryId.length > 0 && entryId.length > 0,
  });
}

export function entryImagesQueryOptions(inventoryId: string, entryId: string) {
  return queryOptions({
    queryKey: inventoryEntryKeys.images(inventoryId, entryId),
    queryFn: () => getEntryImages(inventoryId, entryId),
    enabled: inventoryId.length > 0 && entryId.length > 0,
    staleTime: 10 * 60_000,
  });
}
