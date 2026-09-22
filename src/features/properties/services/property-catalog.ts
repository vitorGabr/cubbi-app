import type {
  DimensionUnit,
  ItemCondition,
  PropertyKind,
  PropertyValue,
  PropertyValueType,
  WeightUnit,
} from '@/features/properties/types/property.types';
import type { AppIconName } from '@/shared/components/ui/app-icon';
import { t } from '@/shared/i18n/translate';

export type PropertyGroup = 'details' | 'measures' | 'purchase' | 'custom';

type PropertyKindSpec = {
  kind: PropertyKind;
  icon: AppIconName;
  group: PropertyGroup;
  compact: boolean;
};

export const PROPERTY_KINDS: readonly PropertyKindSpec[] = [
  { kind: 'quantity', icon: 'copy', group: 'details', compact: false },
  { kind: 'dimensions', icon: 'box', group: 'measures', compact: true },
  { kind: 'weight', icon: 'weight', group: 'measures', compact: true },
  { kind: 'price', icon: 'money', group: 'purchase', compact: true },
  { kind: 'brand', icon: 'tag', group: 'details', compact: false },
  { kind: 'model', icon: 'hash', group: 'details', compact: false },
  { kind: 'purchase-date', icon: 'calendar', group: 'purchase', compact: true },
  { kind: 'warranty', icon: 'shield', group: 'purchase', compact: true },
  { kind: 'expiry', icon: 'clock', group: 'purchase', compact: true },
  { kind: 'color', icon: 'palette', group: 'details', compact: true },
  { kind: 'condition', icon: 'star', group: 'details', compact: true },
  { kind: 'custom', icon: 'add', group: 'custom', compact: false },
];

export const PROPERTY_GROUPS: readonly PropertyGroup[] = [
  'details',
  'measures',
  'purchase',
  'custom',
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

export const CONDITIONS: readonly ItemCondition[] = ['new', 'excellent', 'good', 'used', 'damaged'];

export type CustomValueType = Extract<
  PropertyValueType,
  'text' | 'number' | 'date' | 'boolean' | 'list'
>;

export const CUSTOM_VALUE_TYPES: readonly { type: CustomValueType; icon: AppIconName }[] = [
  { type: 'text', icon: 'text' },
  { type: 'number', icon: 'hash' },
  { type: 'date', icon: 'calendar' },
  { type: 'boolean', icon: 'toggle' },
  { type: 'list', icon: 'list' },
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

export function propertyKindLabel(kind: PropertyKind): string {
  return t(`properties:kinds.${kind}`);
}

export function propertyGroupTitle(group: PropertyGroup): string {
  return t(`properties:groups.${group}`);
}

export function conditionLabel(condition: ItemCondition): string {
  return t(`properties:conditions.${condition}.label`);
}

export function conditionHint(condition: ItemCondition): string {
  return t(`properties:conditions.${condition}.hint`);
}

export function customValueTypeLabel(type: CustomValueType): string {
  return t(`properties:customTypes.${type}`);
}

function isKnownQuantityUnit(unit: string): unit is (typeof QUANTITY_UNITS)[number] {
  return (QUANTITY_UNITS as readonly string[]).includes(unit);
}

export function quantityUnitLabel(unit: string, amount = 2): string {
  if (!isKnownQuantityUnit(unit)) {
    return unit;
  }

  return t(`properties:quantityUnits.${unit}`, { count: amount });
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
