import type { Node } from '@/features/nodes/types/node.types';
import type { EnvironmentArtName } from '@/shared/components/ui/art/art.catalog';
import {
  type EnvironmentIconName,
  type Tint,
  environmentArtFor,
  environmentIconFor,
  glyphTintFor,
} from '@/shared/components/ui/glyph/glyph.catalog';
import { t } from '@/shared/i18n/translate';

export function isEnvironment(node: Pick<Node, 'parentId'>): boolean {
  return node.parentId === null;
}

export function environmentIconOf(node: Pick<Node, 'metadata'>): EnvironmentIconName {
  return environmentIconFor(node.metadata.icon);
}

export function environmentTintOf(node: Pick<Node, 'metadata'>): Tint {
  return glyphTintFor(environmentIconOf(node));
}

export function environmentArtOf(node: Pick<Node, 'metadata'>): EnvironmentArtName | null {
  return environmentArtFor(environmentIconOf(node));
}

export function itemCountLabel(count: number): string {
  return t('nodes:environments.itemCount', { count });
}

export function nodeRowSubtitle(
  node: Pick<Node, 'childrenCount' | 'description'>,
): string | undefined {
  const parts = [
    node.childrenCount > 0 ? itemCountLabel(node.childrenCount) : null,
    node.description,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(' · ') : undefined;
}
