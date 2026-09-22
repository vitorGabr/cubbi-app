import { describe, expect, it } from 'bun:test';

import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

describe('isFirstLoad', () => {
  it('trata como carregamento a restauração do cache, antes de qualquer busca', () => {
    expect(isFirstLoad({ isPending: true, fetchStatus: 'idle' })).toBe(true);
    expect(isFirstLoad({ isPending: true, fetchStatus: 'fetching' })).toBe(true);
  });

  it('não prende a tela carregando quando a busca está pausada sem conexão', () => {
    expect(isFirstLoad({ isPending: true, fetchStatus: 'paused' })).toBe(false);
    expect(isWaitingForNetwork({ isPending: true, fetchStatus: 'paused' })).toBe(true);
  });

  it('ignora a pausa quando já existe dado salvo', () => {
    expect(isFirstLoad({ isPending: false, fetchStatus: 'paused' })).toBe(false);
    expect(isWaitingForNetwork({ isPending: false, fetchStatus: 'paused' })).toBe(false);
  });
});
