import { describe, expect, it } from 'bun:test';

import {
  MAX_RECENT_SEARCHES,
  pushRecentSearch,
  removeRecentSearch,
} from '@/features/nodes/services/recent-searches';

describe('buscas recentes', () => {
  it('coloca o termo novo no topo e remove repetições ignorando maiúsculas', () => {
    expect(pushRecentSearch(['chaves', 'carregador'], 'Carregador')).toEqual([
      'Carregador',
      'chaves',
    ]);
  });

  it('ignora termo vazio e limita o tamanho da lista', () => {
    expect(pushRecentSearch(['a'], '   ')).toEqual(['a']);
    const full = Array.from({ length: MAX_RECENT_SEARCHES }, (_, index) => `t${index}`);
    expect(pushRecentSearch(full, 'novo')).toHaveLength(MAX_RECENT_SEARCHES);
    expect(pushRecentSearch(full, 'novo')[0]).toBe('novo');
  });

  it('remove um termo específico', () => {
    expect(removeRecentSearch(['chaves', 'passaporte'], 'chaves')).toEqual(['passaporte']);
  });
});
