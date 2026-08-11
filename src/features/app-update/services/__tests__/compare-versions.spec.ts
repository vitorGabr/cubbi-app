import { describe, expect, it } from 'bun:test';

import { isNewerVersion } from '@/features/app-update/services/compare-versions';

describe('isNewerVersion', () => {
  it('detecta avanço em qualquer segmento', () => {
    expect(isNewerVersion('2.0.0', '1.9.9')).toBe(true);
    expect(isNewerVersion('1.10.0', '1.9.0')).toBe(true);
    expect(isNewerVersion('1.4.1', '1.4.0')).toBe(true);
  });

  it('não avisa quando a versão instalada está igual ou à frente', () => {
    expect(isNewerVersion('1.4.0', '1.4.0')).toBe(false);
    expect(isNewerVersion('1.4.0', '1.5.0')).toBe(false);
    expect(isNewerVersion('1.4.0', '2.0.0')).toBe(false);
  });

  it('trata segmento ausente como zero', () => {
    expect(isNewerVersion('1.4', '1.4.0')).toBe(false);
    expect(isNewerVersion('1.4.0', '1.4')).toBe(false);
    expect(isNewerVersion('1.4.1', '1.4')).toBe(true);
    expect(isNewerVersion('2', '1.9.9')).toBe(true);
  });

  it('ignora espaços em volta', () => {
    expect(isNewerVersion(' 1.5.0 ', '1.4.0')).toBe(true);
  });

  it('não compara números com zero à esquerda de forma textual', () => {
    expect(isNewerVersion('1.9.0', '1.10.0')).toBe(false);
  });

  it('devolve false para entradas inválidas em vez de arriscar um modal errado', () => {
    expect(isNewerVersion('1.4.0-beta', '1.3.0')).toBe(false);
    expect(isNewerVersion('v1.4.0', '1.3.0')).toBe(false);
    expect(isNewerVersion('1.4.0', '')).toBe(false);
    expect(isNewerVersion('', '1.4.0')).toBe(false);
    expect(isNewerVersion('abc', 'def')).toBe(false);
  });
});
