import type {
  DimensionUnit,
  ItemCondition,
  PropertyKind,
  PropertyValue,
  PropertyValueType,
  WeightUnit,
} from '@/features/properties/types/property.types';
import type { AppIconName } from '@/shared/components/ui/app-icon';

export type PropertyGroup = 'details' | 'measures' | 'purchase' | 'custom';

type PropertyKindSpec = {
  kind: PropertyKind;
  label: string;
  icon: AppIconName;
  group: PropertyGroup;
  compact: boolean;
};

export const PROPERTY_KINDS: readonly PropertyKindSpec[] = [
  { kind: 'quantity', label: 'Quantidade', icon: 'copy', group: 'details', compact: false },
  { kind: 'dimensions', label: 'Dimensões', icon: 'box', group: 'measures', compact: true },
  { kind: 'weight', label: 'Peso', icon: 'weight', group: 'measures', compact: true },
  { kind: 'price', label: 'Valor', icon: 'money', group: 'purchase', compact: true },
  { kind: 'brand', label: 'Marca', icon: 'tag', group: 'details', compact: false },
  { kind: 'model', label: 'Modelo', icon: 'hash', group: 'details', compact: false },
  {
    kind: 'purchase-date',
    label: 'Data da compra',
    icon: 'calendar',
    group: 'purchase',
    compact: true,
  },
  { kind: 'warranty', label: 'Garantia', icon: 'shield', group: 'purchase', compact: true },
  { kind: 'expiry', label: 'Validade', icon: 'clock', group: 'purchase', compact: true },
  { kind: 'color', label: 'Cor', icon: 'palette', group: 'details', compact: true },
  { kind: 'condition', label: 'Condição', icon: 'star', group: 'details', compact: true },
  { kind: 'custom', label: 'Personalizado', icon: 'add', group: 'custom', compact: false },
];

export const PROPERTY_GROUPS: readonly { group: PropertyGroup; title: string }[] = [
  { group: 'details', title: 'Detalhes' },
  { group: 'measures', title: 'Medidas' },
  { group: 'purchase', title: 'Compra' },
  { group: 'custom', title: 'Personalizado' },
];

export const GROUPING_THRESHOLD = 6;

export const QUANTITY_UNITS = [
  'unidades',
  'peças',
  'caixas',
  'pacotes',
  'rolos',
  'kg',
  'litros',
  'pares',
  'metros',
] as const;
export const DIMENSION_UNITS: readonly DimensionUnit[] = ['mm', 'cm', 'm'];
export const WEIGHT_UNITS: readonly WeightUnit[] = ['g', 'kg'];
export const WARRANTY_YEARS = [1, 2, 3, 5] as const;

export const CONDITIONS: readonly { condition: ItemCondition; label: string; hint: string }[] = [
  { condition: 'new', label: 'Novo', hint: 'Nunca usado, como saiu da loja.' },
  { condition: 'excellent', label: 'Excelente', hint: 'Quase sem sinais de uso.' },
  { condition: 'good', label: 'Bom', hint: 'Funciona bem, com marcas leves de uso.' },
  { condition: 'used', label: 'Usado', hint: 'Marcas visíveis, mas cumpre o papel.' },
  { condition: 'damaged', label: 'Danificado', hint: 'Precisa de reparo ou tem defeito.' },
];

export type CustomValueType = Extract<
  PropertyValueType,
  'text' | 'number' | 'date' | 'boolean' | 'list'
>;

export const CUSTOM_VALUE_TYPES: readonly {
  type: CustomValueType;
  label: string;
  icon: AppIconName;
}[] = [
  { type: 'text', label: 'Texto', icon: 'text' },
  { type: 'number', label: 'Número', icon: 'hash' },
  { type: 'date', label: 'Data', icon: 'calendar' },
  { type: 'boolean', label: 'Sim / Não', icon: 'toggle' },
  { type: 'list', label: 'Lista', icon: 'list' },
];

const DEFAULT_TYPE_BY_KIND: Record<PropertyKind, PropertyValueType> = {
  quantity: 'quantity',
  dimensions: 'dimensions',
  weight: 'weight',
  price: 'money',
  brand: 'text',
  model: 'text',
  'purchase-date': 'date',
  warranty: 'date',
  expiry: 'date',
  color: 'text',
  condition: 'condition',
  custom: 'text',
};

export function propertyKindSpec(kind: PropertyKind): PropertyKindSpec {
  const spec = PROPERTY_KINDS.find((candidate) => candidate.kind === kind);

  if (!spec) {
    throw new Error(`Tipo de detalhe desconhecido: ${kind}`);
  }

  return spec;
}

export function emptyValue(type: PropertyValueType, today: string): PropertyValue {
  switch (type) {
    case 'quantity':
      return { type, amount: 1, unit: QUANTITY_UNITS[0] };
    case 'dimensions':
      return { type, width: null, height: null, depth: null, unit: 'cm' };
    case 'weight':
      return { type, amount: 0, unit: 'kg' };
    case 'money':
      return { type, amountCents: 0 };
    case 'text':
      return { type, text: '' };
    case 'number':
      return { type, number: 0 };
    case 'date':
      return { type, date: today };
    case 'boolean':
      return { type, checked: true };
    case 'condition':
      return { type, condition: 'good' };
    case 'list':
      return { type, options: [], selected: null };
  }
}

export function emptyValueForKind(kind: PropertyKind, today: string): PropertyValue {
  return emptyValue(DEFAULT_TYPE_BY_KIND[kind], today);
}
