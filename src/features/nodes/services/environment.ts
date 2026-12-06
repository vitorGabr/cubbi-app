import type { Node } from '@/features/nodes/types/node.types';
import {
  type EnvironmentIconName,
  type EnvironmentTint,
  environmentIconFor,
  environmentTintFor,
} from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import type { RoomArtName } from '@/shared/components/ui/room-art';
import { t } from '@/shared/i18n/translate';

const ROOM_ART_BY_ICON: Partial<Record<EnvironmentIconName, RoomArtName>> = {
  cama: 'quarto',
  panela: 'cozinha',
  sofa: 'sala',
  cabide: 'closet',
  carro: 'garagem',
  'chave-de-boca': 'garagem',
  'caixa-de-ferramentas': 'garagem',
  livro: 'escritorio',
  'caixa-aberta': 'gaveta',
};

export function isEnvironment(node: Pick<Node, 'parentId'>): boolean {
  return node.parentId === null;
}

export function environmentIconOf(node: Pick<Node, 'metadata'>): EnvironmentIconName {
  return environmentIconFor(node.metadata.icon);
}

export function environmentTintOf(node: Pick<Node, 'metadata'>): EnvironmentTint {
  return environmentTintFor(environmentIconOf(node));
}

export function environmentRoomArtOf(node: Pick<Node, 'metadata'>): RoomArtName | null {
  return ROOM_ART_BY_ICON[environmentIconOf(node)] ?? null;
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
