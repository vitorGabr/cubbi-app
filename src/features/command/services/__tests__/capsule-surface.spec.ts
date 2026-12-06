import { describe, expect, it } from 'bun:test';

import { capsuleSurfaceFor } from '@/features/command/services/capsule-surface';

describe('superfície das cápsulas flutuantes', () => {
  it('usa Liquid Glass quando o aparelho e o build oferecem', () => {
    expect(capsuleSurfaceFor({ liquidGlass: true, blur: true })).toBe('glass');
  });

  it('usa desfoque com borda quando só o desfoque nativo existe', () => {
    expect(capsuleSurfaceFor({ liquidGlass: false, blur: true })).toBe('blur');
  });

  it('usa fundo sólido em vez de vidro ou desfoque com transparência reduzida', () => {
    expect(capsuleSurfaceFor({ liquidGlass: true, blur: true, reduceTransparency: true })).toBe(
      'solid',
    );
    expect(capsuleSurfaceFor({ liquidGlass: false, blur: true, reduceTransparency: true })).toBe(
      'solid',
    );
  });

  it('usa fundo de cartão com borda sem nenhum efeito nativo', () => {
    expect(capsuleSurfaceFor({ liquidGlass: false, blur: false })).toBe('solid');
  });
});
