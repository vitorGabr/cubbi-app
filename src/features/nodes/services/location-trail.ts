import type { NodeListItem, NodePathItem } from '@/features/nodes/types/node.types';

const trailSeparator = ' › ';

export function trailOf(node: Pick<NodeListItem, 'id' | 'title' | 'ancestors'>): NodePathItem[] {
  return [...node.ancestors, { id: node.id, title: node.title }];
}

export function isWithin(
  node: Pick<NodeListItem, 'id' | 'ancestors'>,
  excludedId: string | undefined,
): boolean {
  return (
    excludedId !== undefined &&
    (node.id === excludedId || node.ancestors.some((ancestor) => ancestor.id === excludedId))
  );
}

export function trailLabel(trail: readonly NodePathItem[]): string {
  return trail.map((step) => step.title).join(trailSeparator);
}

export function parentTrail(path: readonly NodePathItem[]): NodePathItem[] {
  return path.slice(0, -1);
}
