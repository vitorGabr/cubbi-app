export const inventoryEntryKeys = {
  all: ['inventory-entries'] as const,
  inventory: (inventoryId: string) => [...inventoryEntryKeys.all, inventoryId] as const,
  children: (inventoryId: string, parentId: string | null) =>
    [...inventoryEntryKeys.inventory(inventoryId), 'children', parentId ?? 'root'] as const,
  searches: (inventoryId: string) =>
    [...inventoryEntryKeys.inventory(inventoryId), 'search'] as const,
  search: (inventoryId: string, query: string) =>
    [...inventoryEntryKeys.searches(inventoryId), query] as const,
  details: (inventoryId: string) =>
    [...inventoryEntryKeys.inventory(inventoryId), 'detail'] as const,
  detail: (inventoryId: string, entryId: string) =>
    [...inventoryEntryKeys.details(inventoryId), entryId] as const,
  paths: (inventoryId: string) => [...inventoryEntryKeys.inventory(inventoryId), 'path'] as const,
  path: (inventoryId: string, entryId: string) =>
    [...inventoryEntryKeys.paths(inventoryId), entryId] as const,
  images: (inventoryId: string, entryId: string) =>
    [...inventoryEntryKeys.detail(inventoryId, entryId), 'images'] as const,
};
