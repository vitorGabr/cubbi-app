import type { NodeListItem } from '@/features/nodes/types/node.types';
import { t } from '@/shared/i18n/translate';

const locationSeparator = ' · ';

const maxDepth = 24;

type NodeAncestor = {
  title: string;
  parentId: string | null;
};

export type NodeIndex = ReadonlyMap<string, NodeAncestor>;

export function buildNodeIndex(...lists: (readonly NodeListItem[] | undefined)[]): NodeIndex {
  const index = new Map<string, NodeAncestor>();

  for (const list of lists) {
    for (const node of list ?? []) {
      index.set(node.id, { title: node.title, parentId: node.parentId });
    }
  }

  return index;
}

export function nodeLocationLabel(
  node: Pick<NodeListItem, 'parentId' | 'ancestors'>,
  index: NodeIndex,
): string {
  if (!node.parentId) {
    return t('nodes:search.noLocation');
  }

  if (node.ancestors.length > 0) {
    return node.ancestors.map((ancestor) => ancestor.title).join(locationSeparator);
  }

  const titles: string[] = [];
  let currentId: string | null = node.parentId;

  for (let depth = 0; currentId && depth < maxDepth; depth += 1) {
    const ancestor = index.get(currentId);

    if (!ancestor) {
      break;
    }

    titles.unshift(ancestor.title);
    currentId = ancestor.parentId;
  }

  return titles.join(locationSeparator);
}
