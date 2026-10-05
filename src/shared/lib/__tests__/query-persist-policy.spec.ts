import { describe, expect, it } from 'bun:test';

import { cacheBuster, shouldPersistQuery } from '@/shared/lib/query-persist-policy';

function query(
  queryKey: readonly unknown[],
  data: unknown,
  status: 'success' | 'error' = 'success',
) {
  return { queryKey, state: { status, data } } as unknown as Parameters<
    typeof shouldPersistQuery
  >[0];
}

describe('cacheBuster', () => {
  it('muda quando a versão nativa muda', () => {
    expect(cacheBuster('2.0.2')).not.toBe(cacheBuster('2.0.3'));
  });

  it('se mantém estável entre execuções da mesma versão nativa', () => {
    expect(cacheBuster('2.0.2')).toBe(cacheBuster('2.0.2'));
  });
});

describe('shouldPersistQuery', () => {
  it('guarda inventário, lembretes e resumo', () => {
    expect(shouldPersistQuery(query(['nodes', 'roots'], []))).toBe(true);
    expect(shouldPersistQuery(query(['reminders', 'upcoming'], []))).toBe(true);
    expect(shouldPersistQuery(query(['insights'], {}))).toBe(true);
  });

  it('não guarda assinatura, erros nem resultados montados offline', () => {
    expect(shouldPersistQuery(query(['subscription'], {}))).toBe(false);
    expect(shouldPersistQuery(query(['nodes', 'roots'], undefined, 'error'))).toBe(false);
    expect(
      shouldPersistQuery(
        query(['nodes', 'search', 'all', 'chave'], { data: [], source: 'device' }),
      ),
    ).toBe(false);
  });
});
