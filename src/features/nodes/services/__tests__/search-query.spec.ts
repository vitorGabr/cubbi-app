import { describe, expect, it } from 'bun:test';

import {
  SEARCH_QUERY_MAX_LENGTH,
  searchTextFromParam,
} from '@/features/nodes/services/search-query';

describe('texto inicial da busca', () => {
  it('começa vazio sem parâmetro', () => {
    expect(searchTextFromParam(undefined)).toBe('');
  });

  it('usa o texto digitado no composer das abas', () => {
    expect(searchTextFromParam('carregador')).toBe('carregador');
  });

  it('pega o primeiro valor quando a rota repete o parâmetro', () => {
    expect(searchTextFromParam(['fone', 'cabo'])).toBe('fone');
  });

  it('corta no limite da busca', () => {
    expect(searchTextFromParam('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 20))).toHaveLength(
      SEARCH_QUERY_MAX_LENGTH,
    );
  });
});
