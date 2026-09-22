import {
  conditionLabel,
  GROUPING_THRESHOLD,
  PROPERTY_GROUPS,
  PROPERTY_KINDS,
  type PropertyGroup,
  propertyGroupTitle,
  propertyKindLabel,
  propertyKindSpec,
  quantityUnitLabel,
} from '@/features/properties/services/property-catalog';
import type {
  PropertyDraft,
  PropertyKind,
  PropertyValue,
} from '@/features/properties/types/property.types';
import { intlLocale } from '@/shared/i18n/intl';
import type { AppLocale } from '@/shared/i18n/locale';
import { getLocale } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';
import { formatCompactDate } from '@/shared/lib/date';

const DEFAULT_CURRENCY = 'BRL';

const numberFormats = new Map<AppLocale, Intl.NumberFormat>();
const moneyFormats = new Map<string, Intl.NumberFormat>();

function numberFormat(): Intl.NumberFormat {
  const locale = getLocale();
  let format = numberFormats.get(locale);

  if (!format) {
    format = new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: 3 });
    numberFormats.set(locale, format);
  }

  return format;
}

function moneyFormat(currency: string): Intl.NumberFormat {
  const locale = getLocale();
  const key = `${locale}:${currency}`;
  let format = moneyFormats.get(key);

  if (!format) {
    format = new Intl.NumberFormat(intlLocale(locale), { style: 'currency', currency });
    moneyFormats.set(key, format);
  }

  return format;
}

export function formatNumber(value: number): string {
  return numberFormat().format(value);
}

export function formatMoney(amountCents: number, currency = DEFAULT_CURRENCY): string {
  return moneyFormat(currency).format(amountCents / 100);
}

export function formatPropertyValue(kind: PropertyKind, value: PropertyValue): string {
  switch (value.type) {
    case 'quantity':
      return `${formatNumber(value.amount)} ${quantityUnitLabel(value.unit, value.amount)}`;
    case 'dimensions':
      return `${[value.width, value.height, value.depth]
        .map((side) => (side === null ? '—' : formatNumber(side)))
        .join(' × ')} ${value.unit}`;
    case 'weight':
      return `${formatNumber(value.amount)} ${value.unit}`;
    case 'money':
      return formatMoney(value.amountCents);
    case 'text':
      return value.text;
    case 'number':
      return formatNumber(value.number);
    case 'date':
      return kind === 'warranty'
        ? t('properties:values.warrantyUntil', { date: formatCompactDate(value.date) })
        : formatCompactDate(value.date);
    case 'boolean':
      return value.checked ? t('properties:values.yes') : t('properties:values.no');
    case 'condition':
      return conditionLabel(value.condition);
    case 'list':
      return value.selected ?? '—';
  }
}

export function propertyLabel(property: Pick<PropertyDraft, 'kind' | 'label'>): string {
  return property.kind === 'custom' && property.label
    ? property.label
    : propertyKindLabel(property.kind);
}

export function availableKinds(
  properties: readonly Pick<PropertyDraft, 'kind'>[],
  search = '',
): typeof PROPERTY_KINDS {
  const used = new Set(properties.map((property) => property.kind));
  const term = normalize(search);

  return PROPERTY_KINDS.filter(
    (spec) =>
      (spec.kind === 'custom' || !used.has(spec.kind)) &&
      normalize(propertyKindLabel(spec.kind)).includes(term),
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
      : [
          {
            group: 'details',
            title: propertyGroupTitle('details'),
            columns: 1,
            properties: ordered,
          },
        ];
  }

  return PROPERTY_GROUPS.flatMap((group): PropertySection<Property>[] => {
    const title = propertyGroupTitle(group);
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

export function decimalSeparator(): string {
  return (
    numberFormat()
      .formatToParts(1.1)
      .find((part) => part.type === 'decimal')?.value ?? ','
  );
}

export function parseDecimal(text: string): number | null {
  const separator = decimalSeparator();
  const grouping = separator === ',' ? '.' : ',';
  const parsed = Number(text.split(grouping).join('').replace(separator, '.'));

  return text.trim().length > 0 && Number.isFinite(parsed) ? parsed : null;
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .trim();
}
