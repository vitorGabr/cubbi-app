import { describe, expect, it } from 'bun:test';

import {
  addYears,
  availableKinds,
  formatPropertyValue,
  groupProperties,
  parseDecimal,
  propertyLabel,
} from '@/features/properties/services/property-rules';
import type { PropertyDraft } from '@/features/properties/types/property.types';

const brand: PropertyDraft = { kind: 'brand', value: { type: 'text', text: 'Bosch' } };
const quantity: PropertyDraft = {
  kind: 'quantity',
  value: { type: 'quantity', amount: 1, unit: 'unidades' },
};

describe('formatPropertyValue', () => {
  it('usa a unidade no singular para uma unidade só', () => {
    expect(formatPropertyValue('quantity', quantity.value)).toBe('1 unidade');
    expect(
      formatPropertyValue('quantity', { type: 'quantity', amount: 12, unit: 'unidades' }),
    ).toBe('12 unidades');
  });

  it('marca com travessão a dimensão que falta', () => {
    expect(
      formatPropertyValue('dimensions', {
        type: 'dimensions',
        width: 40,
        height: 30,
        depth: null,
        unit: 'cm',
      }),
    ).toBe('40 × 30 × — cm');
  });

  it('formata peso e valor no padrão brasileiro', () => {
    expect(formatPropertyValue('weight', { type: 'weight', amount: 1.8, unit: 'kg' })).toBe(
      '1,8 kg',
    );
    expect(
      formatPropertyValue('price', { type: 'money', amountCents: 49_990 }).replace(/\s/g, ' '),
    ).toBe('R$ 499,90');
  });

  it('prefixa a garantia com "Até"', () => {
    expect(formatPropertyValue('warranty', { type: 'date', date: '2027-08-20' })).toStartWith(
      'Até 20',
    );
  });
});

describe('propertyLabel', () => {
  it('usa o nome do usuário só nos detalhes personalizados', () => {
    expect(propertyLabel({ kind: 'custom', label: 'Voltagem' })).toBe('Voltagem');
    expect(propertyLabel({ kind: 'brand', label: 'ignorado' })).toBe('Marca');
  });
});

describe('availableKinds', () => {
  it('esconde os tipos já usados, mas nunca o personalizado', () => {
    const kinds = availableKinds([brand, { kind: 'custom' }]).map((spec) => spec.kind);

    expect(kinds).not.toContain('brand');
    expect(kinds).toContain('custom');
  });

  it('busca ignorando acentos e caixa', () => {
    expect(availableKinds([], 'dimensoes').map((spec) => spec.kind)).toEqual(['dimensions']);
  });
});

describe('groupProperties', () => {
  it('mantém uma lista única com até seis detalhes', () => {
    const sections = groupProperties([brand, quantity]);

    expect(sections).toHaveLength(1);
    expect(sections[0]?.properties.map((property) => property.kind)).toEqual(['quantity', 'brand']);
  });

  it('agrupa em seções e usa duas colunas para medidas e compra', () => {
    const kinds = [
      'quantity',
      'brand',
      'color',
      'weight',
      'dimensions',
      'price',
      'custom',
    ] as const;
    const sections = groupProperties(kinds.map((kind) => ({ kind })));

    expect(sections.map((section) => [section.group, section.title, section.columns])).toEqual([
      ['details', 'Detalhes', 1],
      ['details', null, 2],
      ['measures', 'Medidas', 2],
      ['purchase', 'Compra', 2],
      ['custom', 'Personalizado', 1],
    ]);
  });
});

describe('datas e números', () => {
  it('soma anos a partir de uma data ISO', () => {
    expect(addYears('2025-08-20', 2)).toBe('2027-08-20');
  });

  it('lê decimais digitados com vírgula', () => {
    expect(parseDecimal('499,90')).toBe(499.9);
    expect(parseDecimal('')).toBeNull();
  });
});
