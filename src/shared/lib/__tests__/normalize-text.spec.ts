import { describe, expect, it } from 'bun:test';

import { normalizeText } from '@/shared/lib/normalize-text';

describe('normalizeText', () => {
  it('tira acentos, cedilha e maiúsculas', () => {
    expect(normalizeText('  Pressão e AÇÚCAR ')).toBe('pressao e acucar');
  });

  it('mantém a ñ comparável com n', () => {
    expect(normalizeText('Año')).toBe('ano');
  });
});
