import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';

import { propertyFormSchema } from '@/features/properties/schemas/property.schema';

function firstIssue(input: unknown): string | undefined {
  return v.safeParse(propertyFormSchema, input).issues?.[0]?.message;
}

describe('propertyFormSchema', () => {
  it('exige nome só no detalhe personalizado', () => {
    const value = { type: 'boolean', checked: true };

    expect(firstIssue({ kind: 'custom', label: '  ', value })).toBe('Dê um nome ao detalhe.');
    expect(firstIssue({ kind: 'custom', label: 'Bivolt', value })).toBeUndefined();
    expect(
      firstIssue({ kind: 'condition', label: '', value: { type: 'boolean', checked: true } }),
    ).toBeUndefined();
  });

  it('recusa texto vazio, valor zerado, peso zerado e dimensões em branco', () => {
    expect(firstIssue({ kind: 'brand', label: '', value: { type: 'text', text: '  ' } })).toBe(
      'Preencha o detalhe.',
    );
    expect(firstIssue({ kind: 'price', label: '', value: { type: 'money', amountCents: 0 } })).toBe(
      'Informe o valor.',
    );
    expect(
      firstIssue({ kind: 'weight', label: '', value: { type: 'weight', amount: 0, unit: 'kg' } }),
    ).toBe('Informe o peso.');
    expect(
      firstIssue({
        kind: 'dimensions',
        label: '',
        value: { type: 'dimensions', width: null, height: null, depth: null, unit: 'cm' },
      }),
    ).toBe('Informe ao menos uma medida.');
  });

  it('exige ao menos uma opção na lista', () => {
    expect(
      firstIssue({
        kind: 'custom',
        label: 'Voltagem',
        value: { type: 'list', options: [], selected: null },
      }),
    ).toBe('Adicione ao menos uma opção.');
  });

  it('devolve texto e nome já aparados', () => {
    const data = v.parse(propertyFormSchema, {
      kind: 'custom',
      label: ' Voltagem ',
      value: { type: 'text', text: ' Bivolt ' },
    });

    expect(data.label).toBe('Voltagem');
    expect(data.value).toEqual({ type: 'text', text: 'Bivolt' });
  });
});
