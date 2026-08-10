import type { InventoryEntry } from '@/features/inventory-entries/types/inventory-entry.types';

type ReadInventoryEntryChildren = (
  parentId: string | null,
) => Promise<readonly InventoryEntry[]>;

export async function collectInventoryTreeEntries(
  readChildren: ReadInventoryEntryChildren,
): Promise<InventoryEntry[]> {
  const entries: InventoryEntry[] = [];
  const visitedEntries = new Set<string>();
  const visitedParents = new Set<string>();
  let parentIds: (string | null)[] = [null];

  while (parentIds.length > 0) {
    const nextParentIds = parentIds.filter((parentId) => {
      const key = parentId ?? 'root';

      if (visitedParents.has(key)) {
        return false;
      }

      visitedParents.add(key);
      return true;
    });
    const levels = await Promise.all(nextParentIds.map(readChildren));
    parentIds = [];

    for (const level of levels) {
      for (const entry of level) {
        if (visitedEntries.has(entry.id)) {
          continue;
        }

        visitedEntries.add(entry.id);
        entries.push(entry);

        if (entry.isContainer) {
          parentIds.push(entry.id);
        }
      }
    }
  }

  return entries;
}
