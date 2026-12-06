import { describe, expect, it } from 'bun:test';

import { tabIconFor, tabLabelKeyFor } from '@/features/command/services/tabs';

describe('abas da barra inferior', () => {
  it('usa só ícone para Início, Compartilhar e Mais', () => {
    expect(tabIconFor('(home)')).toBe('home');
    expect(tabIconFor('share')).toBe('users');
    expect(tabIconFor('settings')).toBe('grid');
  });

  it('mantém um rótulo acessível para cada aba', () => {
    expect(tabLabelKeyFor('(home)')).toBe('tabs.home');
    expect(tabLabelKeyFor('share')).toBe('tabs.share');
    expect(tabLabelKeyFor('settings')).toBe('tabs.more');
  });

  it('cai em Início para rotas desconhecidas', () => {
    expect(tabIconFor('outra')).toBe('home');
    expect(tabLabelKeyFor('outra')).toBe('tabs.home');
  });
});
