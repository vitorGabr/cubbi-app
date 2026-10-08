import type { Node, NodeMetadata } from '@/features/nodes/types/node.types';
import type { Icon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import type { resources } from '@/shared/i18n/locales';
import { t } from '@/shared/i18n/translate';
import { normalizeText } from '@/shared/lib/normalize-text';

export const ITEM_ICON_CATEGORIES = [
  'casa',
  'eletronicos',
  'ferramentas',
  'viagem',
  'pessoal',
] as const;

export type ItemIconCategory = (typeof ITEM_ICON_CATEGORIES)[number];

type ItemIconEntry = {
  name: Icon3DName;
  category: ItemIconCategory;
};

export const ITEM_ICONS = [
  { name: 'chave', category: 'pessoal' },
  { name: 'fone-de-ouvido', category: 'eletronicos' },
  { name: 'livro', category: 'casa' },
  { name: 'caixa-de-ferramentas', category: 'ferramentas' },
  { name: 'mochila', category: 'viagem' },
  { name: 'mala-de-viagem', category: 'viagem' },
  { name: 'caixa-aberta', category: 'casa' },
  { name: 'pilhas', category: 'eletronicos' },
  { name: 'controle-remoto', category: 'eletronicos' },
  { name: 'carregador', category: 'eletronicos' },
  { name: 'camera', category: 'eletronicos' },
  { name: 'lanterna', category: 'ferramentas' },
  { name: 'chave-de-boca', category: 'ferramentas' },
  { name: 'tesoura', category: 'ferramentas' },
  { name: 'kit-de-costura', category: 'casa' },
  { name: 'guarda-chuva', category: 'viagem' },
  { name: 'carro', category: 'viagem' },
  { name: 'tenis', category: 'pessoal' },
  { name: 'oculos', category: 'pessoal' },
  { name: 'documentos', category: 'pessoal' },
  { name: 'remedios', category: 'pessoal' },
  { name: 'panela', category: 'casa' },
  { name: 'cabide', category: 'casa' },
  { name: 'bloco-de-notas', category: 'casa' },
  { name: 'lapis', category: 'casa' },
  { name: 'cama', category: 'casa' },
  { name: 'sofa', category: 'casa' },
] as const satisfies ReadonlyArray<ItemIconEntry>;

export type ItemIconName = (typeof ITEM_ICONS)[number]['name'];

type ItemIconMessages = (typeof resources)['pt-BR']['nodes']['itemIcons'];

type ItemIconCatalogCheck = Record<ItemIconName, ItemIconMessages[ItemIconName]>;

export const DEFAULT_ITEM_ICON: ItemIconName = 'caixa-aberta';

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

export function itemIconLabel(name: ItemIconName): string {
  return itemIconCatalog()[name].label;
}

export function itemIconCategoryLabel(category: ItemIconCategory): string {
  return t(`nodes:itemIconCategories.${category}`);
}

export function itemIconOf(node: Pick<Node, 'metadata'>): ItemIconName {
  return isItemIconName(node.metadata.icon) ? node.metadata.icon : DEFAULT_ITEM_ICON;
}

export function withItemIcon(metadata: NodeMetadata | undefined, icon: ItemIconName): NodeMetadata {
  return { ...metadata, icon };
}

export function itemNameSuggestions(icon: ItemIconName): readonly string[] {
  return t(`nodes:itemIcons.${icon}.suggestions`, { returnObjects: true });
}

export function searchItemIcons(
  query: string,
  category: ItemIconCategory | 'all' = 'all',
): ItemIconName[] {
  const normalized = normalizeText(query);
  const catalog = itemIconCatalog();
  return ITEM_ICONS.filter((icon) => {
    if (category !== 'all' && icon.category !== category) {
      return false;
    }
    if (normalized === '') {
      return true;
    }
    const entry = catalog[icon.name];
    return (
      normalizeText(entry.label).includes(normalized) ||
      entry.suggestions.some((suggestion) => normalizeText(suggestion).includes(normalized))
    );
  }).map((icon) => icon.name);
}

const MIN_WORD_LENGTH = 4;
const STEM_LENGTH = 5;

export function guessItemIcon(title: string): ItemIconName {
  const titleWords = significantWords(title);
  const catalog = itemIconCatalog();
  const matches = (texts: readonly string[]) =>
    texts.flatMap(significantWords).some((word) => titleWords.some((part) => sameStem(part, word)));

  return (
    ITEM_ICONS.find((icon) => matches([catalog[icon.name].label]))?.name ??
    ITEM_ICONS.find((icon) => matches(catalog[icon.name].suggestions))?.name ??
    DEFAULT_ITEM_ICON
  );
}

function significantWords(text: string): string[] {
  return normalizeText(text)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= MIN_WORD_LENGTH);
}

function sameStem(left: string, right: string): boolean {
  const length = Math.min(left.length, right.length, STEM_LENGTH);

  if (length < STEM_LENGTH) {
    return left === right;
  }

  return left.slice(0, length) === right.slice(0, length);
}

function itemIconCatalog(): ItemIconCatalogCheck {
  return t('nodes:itemIcons', { returnObjects: true });
}
