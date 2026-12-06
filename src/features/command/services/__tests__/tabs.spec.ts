import { describe, expect, it } from 'bun:test';

import { APP_TABS, tabIndicatorOffset } from '@/features/command/services/tabs';

describe('abas da barra inferior', () => {
  it('mantém Início, Compartilhar e Mais nessa ordem', () => {
    expect(APP_TABS.map((tab) => tab.name)).toEqual(['(home)', 'share', 'settings']);
    expect(APP_TABS.map((tab) => tab.href)).toEqual(['/', '/share', '/settings']);
  });

  it('usa só ícone, com um rótulo acessível para cada aba', () => {
    expect(APP_TABS.map((tab) => tab.icon)).toEqual(['home', 'users', 'grid']);
    expect(APP_TABS.map((tab) => tab.labelKey)).toEqual(['tabs.home', 'tabs.share', 'tabs.more']);
  });
});

describe('pílula da aba ativa', () => {
  it('fica sob a primeira aba no início', () => {
    expect(tabIndicatorOffset(0, 76, 4)).toBe(0);
  });

  it('anda uma aba mais o espaço entre elas', () => {
    expect(tabIndicatorOffset(1, 76, 4)).toBe(80);
    expect(tabIndicatorOffset(2, 76, 4)).toBe(160);
  });

  it('não sai da cápsula com índice inválido', () => {
    expect(tabIndicatorOffset(-1, 76, 4)).toBe(0);
  });
});
