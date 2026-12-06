import { describe, expect, it } from 'bun:test';

import { APP_TABS, tabCapsuleOffset } from '@/features/command/services/tabs';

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

describe('cápsula da aba ativa', () => {
  it('fica sob a primeira aba no início', () => {
    expect(tabCapsuleOffset(0, 84, 30)).toBe(0);
  });

  it('anda uma aba mais o espaço entre elas', () => {
    expect(tabCapsuleOffset(1, 84, 30)).toBe(114);
    expect(tabCapsuleOffset(2, 84, 30)).toBe(228);
  });

  it('não sai da faixa com índice inválido', () => {
    expect(tabCapsuleOffset(-1, 84, 30)).toBe(0);
  });
});
