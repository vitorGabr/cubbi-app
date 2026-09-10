import type { Node } from '@/features/nodes/types/node.types';
import {
  type EnvironmentIconName,
  type EnvironmentTint,
  environmentIconFor,
  environmentTintFor,
} from '@/shared/components/ui/icon-3d/icon-3d.catalog';

export function isEnvironment(node: Pick<Node, 'parentId'>): boolean {
  return node.parentId === null;
}

export function environmentIconOf(node: Pick<Node, 'metadata'>): EnvironmentIconName {
  return environmentIconFor(node.metadata.icon);
}

export function environmentTintOf(node: Pick<Node, 'metadata'>): EnvironmentTint {
  return environmentTintFor(environmentIconOf(node));
}

export function itemCountLabel(count: number): string {
  if (count === 0) {
    return 'Nenhum item';
  }
  return count === 1 ? '1 item' : `${count} itens`;
}
