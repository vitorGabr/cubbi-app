import type { Node, NodeMetadata } from '@/features/nodes/types/node.types';
import type { Icon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

export const ITEM_ICONS = [
  { name: 'pilhas', label: 'Pilhas' },
  { name: 'controle-remoto', label: 'Controle remoto' },
  { name: 'guarda-chuva', label: 'Guarda-chuva' },
  { name: 'mochila', label: 'Mochila' },
  { name: 'tenis', label: 'Tênis' },
  { name: 'tesoura', label: 'Tesoura' },
  { name: 'lanterna', label: 'Lanterna' },
  { name: 'kit-de-costura', label: 'Kit de costura' },
  { name: 'remedios', label: 'Remédios' },
  { name: 'documentos', label: 'Documentos' },
  { name: 'carregador', label: 'Carregador' },
  { name: 'oculos', label: 'Óculos' },
  { name: 'caixa-aberta', label: 'Caixa' },
  { name: 'chave', label: 'Chave' },
  { name: 'livro', label: 'Livro' },
  { name: 'fone-de-ouvido', label: 'Fone de ouvido' },
  { name: 'mala-de-viagem', label: 'Mala' },
  { name: 'caixa-de-ferramentas', label: 'Ferramentas' },
  { name: 'chave-de-boca', label: 'Chave de boca' },
  { name: 'camera', label: 'Câmera' },
  { name: 'panela', label: 'Panela' },
  { name: 'cabide', label: 'Cabide' },
  { name: 'bloco-de-notas', label: 'Bloco de notas' },
  { name: 'lapis', label: 'Lápis' },
  { name: 'carro', label: 'Carro' },
  { name: 'cama', label: 'Cama' },
  { name: 'sofa', label: 'Sofá' },
] as const satisfies ReadonlyArray<{ name: Icon3DName; label: string }>;

export type ItemIconName = (typeof ITEM_ICONS)[number]['name'];

export function itemIconOf(node: Pick<Node, 'metadata'>): ItemIconName {
  return ITEM_ICONS.find((icon) => icon.name === node.metadata.icon)?.name ?? 'caixa-aberta';
}

export function withItemIcon(metadata: NodeMetadata | undefined, icon: ItemIconName): NodeMetadata {
  return { ...metadata, icon };
}
