import { describe, expect, it } from 'bun:test';

import {
  APP_TABS,
  TAB_RAIL_METRICS,
  tabIndicatorOffset,
  tabRailWidth,
} from '@/features/command/services/tabs';

describe('abas da barra inferior', () => {
  it('mantém Início, Compartilhar e Mais nessa ordem', () => {
    expect(APP_TABS.map((tab) => tab.name)).toEqual(['(home)', 'share', 'settings']);
    expect(APP_TABS.map((tab) => tab.href)).toEqual(['/', '/share', '/settings']);
  });

  it('usa só ícone, com um rótulo acessível para cada aba', () => {
    expect(APP_TABS.map((tab) => tab.icon)).toEqual(['home', 'users', 'grid']);
    expect(APP_TABS.map((tab) => tab.labelKey)).toEqual(['tabs.home', 'tabs.share', 'tabs.more']);
  });

  it('usa símbolos do sistema, com a versão preenchida na aba ativa, na barra nativa', () => {
    expect(APP_TABS.map((tab) => tab.symbol)).toEqual(['house', 'person.2', 'square.grid.2x2']);
    expect(APP_TABS.map((tab) => tab.selectedSymbol)).toEqual([
      'house.fill',
      'person.2.fill',
      'square.grid.2x2.fill',
    ]);
  });
});

describe('pílula da aba ativa', () => {
  const { tabWidth, tabHeight, gap } = TAB_RAIL_METRICS;

  it('mantém a altura de toque mesmo com uma pílula visual menor', () => {
    expect(tabHeight).toBeGreaterThanOrEqual(44);
  });
  it('fica sob a primeira aba no início', () => {
    expect(tabIndicatorOffset(0, tabWidth, gap)).toBe(0);
  });

  it('anda uma aba mais o espaço entre elas', () => {
    expect(tabIndicatorOffset(1, tabWidth, gap)).toBe(86);
    expect(tabIndicatorOffset(2, tabWidth, gap)).toBe(172);
  });

  it('não sai da fileira com índice inválido', () => {
    expect(tabIndicatorOffset(-1, tabWidth, gap)).toBe(0);
  });
});

describe('largura da fileira de abas', () => {
  it('soma as abas e os espaços entre elas', () => {
    expect(tabRailWidth(3, 66, 20)).toBe(238);
  });

  it('não tem largura sem abas', () => {
    expect(tabRailWidth(0, 66, 20)).toBe(0);
  });
});
