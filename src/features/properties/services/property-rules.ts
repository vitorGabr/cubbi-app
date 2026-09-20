import {
  CONDITIONS,
  GROUPING_THRESHOLD,
  PROPERTY_GROUPS,
  PROPERTY_KINDS,
  type PropertyGroup,
  propertyKindSpec,
} from '@/features/properties/services/property-catalog';
import type {
  PropertyDraft,
  PropertyKind,
  PropertyValue,
} from '@/features/properties/types/property.types';
import { formatCompactDate } from '@/shared/lib/date';

const numberFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const moneyFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const SINGULAR_UNITS: Record<string, string> = {
  unidades: 'unidade',
  peças: 'peça',
  caixas: 'caixa',
  pacotes: 'pacote',
  rolos: 'rolo',
  litros: 'litro',
  pares: 'par',
  metros: 'metro',
};

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatPropertyValue(kind: PropertyKind, value: PropertyValue): string {
  switch (value.type) {
    case 'quantity':
      return `${formatNumber(value.amount)} ${value.amount === 1 ? (SINGULAR_UNITS[value.unit] ?? value.unit) : value.unit}`;
    case 'dimensions':
      return `${[value.width, value.height, value.depth]
        .map((side) => (side === null ? '—' : formatNumber(side)))
        .join(' × ')} ${value.unit}`;
    case 'weight':
      return `${formatNumber(value.amount)} ${value.unit}`;
    case 'money':
      return moneyFormat.format(value.amountCents / 100);
    case 'text':
      return value.text;
    case 'number':
      return formatNumber(value.number);
    case 'date':
      return kind === 'warranty'
        ? `Até ${formatCompactDate(value.date)}`
        : formatCompactDate(value.date);
    case 'boolean':
      return value.checked ? 'Sim' : 'Não';
    case 'condition':
      return CONDITIONS.find((option) => option.condition === value.condition)?.label ?? '';
    case 'list':
      return value.selected ?? '—';
  }
}

export function propertyLabel(property: Pick<PropertyDraft, 'kind' | 'label'>): string {
  return property.kind === 'custom' && property.label
    ? property.label
    : propertyKindSpec(property.kind).label;
}

export function availableKinds(
  properties: readonly Pick<PropertyDraft, 'kind'>[],
  search = '',
): typeof PROPERTY_KINDS {
  const used = new Set(properties.map((property) => property.kind));
  const term = normalize(search);

  return PROPERTY_KINDS.filter(
    (spec) =>
      (spec.kind === 'custom' || !used.has(spec.kind)) && normalize(spec.label).includes(term),
  );
}

export type PropertySection<Property> = {
  group: PropertyGroup;
  title: string | null;
  columns: 1 | 2;
  properties: Property[];
};

export function groupProperties<Property extends Pick<PropertyDraft, 'kind'>>(
  properties: readonly Property[],
): PropertySection<Property>[] {
  const ordered = PROPERTY_KINDS.flatMap((spec) =>
    properties.filter((property) => property.kind === spec.kind),
  );

  if (ordered.length <= GROUPING_THRESHOLD) {
    return ordered.length === 0
      ? []
      : [{ group: 'details', title: 'Detalhes', columns: 1, properties: ordered }];
  }

  return PROPERTY_GROUPS.flatMap(({ group, title }): PropertySection<Property>[] => {
    const members = ordered.filter((property) => propertyKindSpec(property.kind).group === group);

    if (members.length === 0) {
      return [];
    }

    if (group !== 'details') {
      return [{ group, title, columns: group === 'custom' ? 1 : 2, properties: members }];
    }

    const compact = members.filter((property) => propertyKindSpec(property.kind).compact);
    const wide = members.filter((property) => !propertyKindSpec(property.kind).compact);

    return [
      { group, title, columns: 1 as const, properties: wide },
      { group, title: null, columns: 2 as const, properties: compact },
    ].filter((section) => section.properties.length > 0);
  });
}

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromIsoDate(value: string): Date {
  const [year = 1970, month = 1, day = 1] = value.split('-').map(Number);

  return new Date(year, month - 1, day);
}

export function addYears(isoDate: string, years: number): string {
  const date = fromIsoDate(isoDate);
  date.setFullYear(date.getFullYear() + years);

  return toIsoDate(date);
}

export function parseDecimal(text: string): number | null {
  const parsed = Number(text.replace(/\./g, '').replace(',', '.'));

  return text.trim().length > 0 && Number.isFinite(parsed) ? parsed : null;
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .trim();
}
