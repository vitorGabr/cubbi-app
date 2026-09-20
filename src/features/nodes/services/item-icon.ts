import type { Node, NodeIconOption, NodeMetadata } from '@/features/nodes/types/node.types';
import type { Icon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

export const ITEM_ICON_CATEGORIES = [
  { key: 'casa', label: 'Casa' },
  { key: 'eletronicos', label: 'Eletrônicos' },
  { key: 'ferramentas', label: 'Ferramentas' },
  { key: 'viagem', label: 'Viagem' },
  { key: 'pessoal', label: 'Pessoal' },
] as const;

export type ItemIconCategory = (typeof ITEM_ICON_CATEGORIES)[number]['key'];

type ItemIconEntry = {
  name: Icon3DName;
  label: string;
  category: ItemIconCategory;
  /** Nomes sugeridos na etapa de nome quando este ícone está selecionado. */
  suggestions: readonly string[];
};

export const ITEM_ICONS = [
  {
    name: 'chave',
    label: 'Chave',
    category: 'pessoal',
    suggestions: ['Chaves de casa', 'Chaves do carro', 'Chaves reserva', 'Chaves do portão'],
  },
  {
    name: 'fone-de-ouvido',
    label: 'Fone de ouvido',
    category: 'eletronicos',
    suggestions: ['Fone de ouvido', 'Fone bluetooth', 'Fone do trabalho'],
  },
  {
    name: 'livro',
    label: 'Livro',
    category: 'casa',
    suggestions: ['Livro', 'Caderno', 'Agenda'],
  },
  {
    name: 'caixa-de-ferramentas',
    label: 'Ferramentas',
    category: 'ferramentas',
    suggestions: ['Caixa de ferramentas', 'Furadeira', 'Kit de parafusos'],
  },
  {
    name: 'mochila',
    label: 'Mochila',
    category: 'viagem',
    suggestions: ['Mochila', 'Mochila de viagem', 'Bolsa'],
  },
  {
    name: 'mala-de-viagem',
    label: 'Mala',
    category: 'viagem',
    suggestions: ['Mala grande', 'Mala de mão', 'Mala de bordo'],
  },
  {
    name: 'caixa-aberta',
    label: 'Caixa',
    category: 'casa',
    suggestions: ['Caixa de lembranças', 'Caixa de cabos', 'Caixa de fotos'],
  },
  {
    name: 'pilhas',
    label: 'Pilhas',
    category: 'eletronicos',
    suggestions: ['Pilhas', 'Pilhas AA', 'Pilhas recarregáveis'],
  },
  {
    name: 'controle-remoto',
    label: 'Controle remoto',
    category: 'eletronicos',
    suggestions: ['Controle da TV', 'Controle do ar', 'Controle do portão'],
  },
  {
    name: 'carregador',
    label: 'Carregador',
    category: 'eletronicos',
    suggestions: ['Carregador do celular', 'Carregador do notebook', 'Cabo USB'],
  },
  {
    name: 'camera',
    label: 'Câmera',
    category: 'eletronicos',
    suggestions: ['Câmera', 'Câmera fotográfica', 'Lente da câmera'],
  },
  {
    name: 'lanterna',
    label: 'Lanterna',
    category: 'ferramentas',
    suggestions: ['Lanterna', 'Lanterna de emergência'],
  },
  {
    name: 'chave-de-boca',
    label: 'Chave de boca',
    category: 'ferramentas',
    suggestions: ['Chave de boca', 'Chave inglesa', 'Jogo de chaves'],
  },
  {
    name: 'tesoura',
    label: 'Tesoura',
    category: 'ferramentas',
    suggestions: ['Tesoura', 'Tesoura de cozinha', 'Estilete'],
  },
  {
    name: 'kit-de-costura',
    label: 'Kit de costura',
    category: 'casa',
    suggestions: ['Kit de costura', 'Linhas e agulhas', 'Botões'],
  },
  {
    name: 'guarda-chuva',
    label: 'Guarda-chuva',
    category: 'viagem',
    suggestions: ['Guarda-chuva', 'Capa de chuva'],
  },
  {
    name: 'carro',
    label: 'Carro',
    category: 'viagem',
    suggestions: ['Documento do carro', 'Estepe', 'Macaco do carro'],
  },
  {
    name: 'tenis',
    label: 'Tênis',
    category: 'pessoal',
    suggestions: ['Tênis de corrida', 'Tênis branco', 'Chinelo'],
  },
  {
    name: 'oculos',
    label: 'Óculos',
    category: 'pessoal',
    suggestions: ['Óculos de sol', 'Óculos de grau', 'Óculos reserva'],
  },
  {
    name: 'documentos',
    label: 'Documentos',
    category: 'pessoal',
    suggestions: ['Passaporte', 'Documentos', 'Certidões'],
  },
  {
    name: 'remedios',
    label: 'Remédios',
    category: 'pessoal',
    suggestions: ['Remédios', 'Caixa de remédios', 'Vitaminas'],
  },
  {
    name: 'panela',
    label: 'Panela',
    category: 'casa',
    suggestions: ['Panela de pressão', 'Frigideira', 'Forma de bolo'],
  },
  {
    name: 'cabide',
    label: 'Cabide',
    category: 'casa',
    suggestions: ['Cabides', 'Roupa de festa', 'Casaco de inverno'],
  },
  {
    name: 'bloco-de-notas',
    label: 'Bloco de notas',
    category: 'casa',
    suggestions: ['Bloco de notas', 'Post-its', 'Caderno de receitas'],
  },
  {
    name: 'lapis',
    label: 'Lápis',
    category: 'casa',
    suggestions: ['Lápis', 'Canetas', 'Estojo'],
  },
  {
    name: 'cama',
    label: 'Cama',
    category: 'casa',
    suggestions: ['Roupa de cama', 'Travesseiro extra', 'Edredom'],
  },
  {
    name: 'sofa',
    label: 'Sofá',
    category: 'casa',
    suggestions: ['Manta do sofá', 'Almofadas', 'Capa do sofá'],
  },
] as const satisfies ReadonlyArray<ItemIconEntry>;

export type ItemIconName = (typeof ITEM_ICONS)[number]['name'];

export const DEFAULT_ITEM_ICON: ItemIconName = 'caixa-aberta';

/** Ícones em destaque na primeira etapa do cadastro (antes de abrir "Mais"). */
export const FEATURED_ITEM_ICONS: readonly ItemIconName[] = [
  'chave',
  'fone-de-ouvido',
  'livro',
  'caixa-de-ferramentas',
  'mochila',
  'mala-de-viagem',
  'caixa-aberta',
];

export function isItemIconName(value: unknown): value is ItemIconName {
  return ITEM_ICONS.some((icon) => icon.name === value);
}

export function itemIconEntry(name: ItemIconName) {
  return ITEM_ICONS.find((icon) => icon.name === name) ?? ITEM_ICONS[0];
}

export function itemIconOf(node: Pick<Node, 'metadata'>): ItemIconName {
  return isItemIconName(node.metadata.icon) ? node.metadata.icon : DEFAULT_ITEM_ICON;
}

export function withItemIcon(metadata: NodeMetadata | undefined, icon: ItemIconName): NodeMetadata {
  return { ...metadata, icon };
}

const ITEM_ICON_OPTION_LABEL_MAX_LENGTH = 160;

export function itemIconOptions(): NodeIconOption[] {
  return ITEM_ICONS.map((icon) => ({
    name: icon.name,
    label: `${icon.label}: ${icon.suggestions.join(', ')}`.slice(
      0,
      ITEM_ICON_OPTION_LABEL_MAX_LENGTH,
    ),
  }));
}

export function itemNameSuggestions(icon: ItemIconName): readonly string[] {
  return itemIconEntry(icon).suggestions;
}

export function searchItemIcons(
  query: string,
  category: ItemIconCategory | 'all' = 'all',
): ItemIconName[] {
  const normalized = normalizeText(query);
  return ITEM_ICONS.filter(
    (icon) =>
      (category === 'all' || icon.category === category) &&
      (normalized === '' ||
        normalizeText(icon.label).includes(normalized) ||
        icon.suggestions.some((suggestion) => normalizeText(suggestion).includes(normalized))),
  ).map((icon) => icon.name);
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase();
}
