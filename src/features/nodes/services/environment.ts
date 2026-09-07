import type { Node } from '@/features/nodes/types/node.types';
import {
  type EnvironmentIconName,
  type EnvironmentTint,
  environmentIconFor,
  environmentTintFor,
} from '@/shared/components/ui/icon-3d/icon-3d.catalog';

/**
 * Na v2 um "ambiente" é um node do topo da árvore e um "item" é um filho dele. A API não
 * conhece essa distinção: ela mora só aqui e no `parentId`.
 */
export function isEnvironment(node: Pick<Node, 'parentId'>): boolean {
  return node.parentId === null;
}

/** Ícone escolhido pelo usuário em `metadata.icon`; ambientes da v1 caem no padrão. */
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
