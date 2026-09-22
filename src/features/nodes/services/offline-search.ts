import type { QueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import type {
  NodeDetails,
  NodeListItem,
  NodeSearchResult,
} from '@/features/nodes/types/node.types';
import type { NodeProperty } from '@/features/properties/types/property.types';

import { normalizeText } from '@/shared/lib/normalize-text';

type CachedNodes = {
  nodes: NodeListItem[];
  propertyTexts: ReadonlyMap<string, readonly string[]>;
};

function isListItem(value: unknown): value is NodeListItem {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'title' in value &&
    'ancestors' in value &&
    Array.isArray(value.ancestors)
  );
}

function isSearchResult(value: unknown): value is NodeSearchResult {
  return (
    typeof value === 'object' && value !== null && 'data' in value && Array.isArray(value.data)
  );
}

function isNodeDetails(value: unknown): value is NodeDetails {
  return (
    typeof value === 'object' &&
    value !== null &&
    'node' in value &&
    'path' in value &&
    Array.isArray(value.path)
  );
}

function isPropertyList(value: unknown): value is NodeProperty[] {
  return (
    Array.isArray(value) &&
    value.every(
      (entry: unknown) =>
        typeof entry === 'object' && entry !== null && 'kind' in entry && 'value' in entry,
    )
  );
}

function listItemFromDetails(details: NodeDetails): NodeListItem {
  return {
    ...details.node,
    thumbnailUrl: details.images[0]?.url ?? null,
    ancestors: details.path.slice(0, -1),
  };
}

function propertyText(property: NodeProperty): string | null {
  switch (property.value.type) {
    case 'text':
      return property.value.text;
    case 'list':
      return property.value.selected;
    default:
      return null;
  }
}

function isTrashKey(queryKey: readonly unknown[]): boolean {
  const trashKey = nodeKeys.trash();

  return trashKey.every((segment, index) => queryKey[index] === segment);
}

export function collectCachedNodes(queryClient: QueryClient): CachedNodes {
  const nodes = new Map<string, NodeListItem>();
  const propertyTexts = new Map<string, string[]>();

  function remember(node: NodeListItem): void {
    if (node.archivedAt === null) {
      nodes.set(node.id, node);
    }
  }

  for (const [queryKey, data] of queryClient.getQueriesData({ queryKey: nodeKeys.all })) {
    if (isTrashKey(queryKey)) {
      continue;
    }

    if (queryKey.at(-1) === 'properties' && typeof queryKey.at(-2) === 'string') {
      if (isPropertyList(data)) {
        propertyTexts.set(
          String(queryKey.at(-2)),
          data.flatMap((property) => propertyText(property) ?? []),
        );
      }
      continue;
    }

    if (Array.isArray(data)) {
      data.filter(isListItem).forEach(remember);
    } else if (isSearchResult(data)) {
      data.data.filter(isListItem).forEach(remember);
    } else if (isNodeDetails(data) && !nodes.has(data.node.id)) {
      remember(listItemFromDetails(data));
    }
  }

  return { nodes: [...nodes.values()], propertyTexts };
}

function matchRank(node: NodeListItem, term: string, propertyTexts: readonly string[]): number {
  if (normalizeText(node.title).includes(term)) {
    return 3;
  }

  if (node.description && normalizeText(node.description).includes(term)) {
    return 2;
  }

  return propertyTexts.some((text) => normalizeText(text).includes(term)) ? 1 : 0;
}

export function rankCachedNodes(
  { nodes, propertyTexts }: CachedNodes,
  query: string,
  rootId?: string,
): NodeListItem[] {
  const term = normalizeText(query);

  if (term.length === 0) {
    return [];
  }

  const matches = nodes
    .filter(
      (node) =>
        rootId === undefined ||
        (node.id !== rootId && node.ancestors.some((ancestor) => ancestor.id === rootId)),
    )
    .map((node) => ({ node, rank: matchRank(node, term, propertyTexts.get(node.id) ?? []) }))
    .filter((entry) => entry.rank > 0);

  matches.sort(
    (left, right) =>
      right.rank - left.rank || right.node.updatedAt.localeCompare(left.node.updatedAt),
  );

  return matches.map((entry) => entry.node);
}

export function searchCachedNodes(
  queryClient: QueryClient,
  query: string,
  rootId?: string,
): NodeSearchResult {
  const data = rankCachedNodes(collectCachedNodes(queryClient), query, rootId);

  return {
    data,
    meta: { total: data.length, limit: data.length, offset: 0 },
    source: 'device',
  };
}
