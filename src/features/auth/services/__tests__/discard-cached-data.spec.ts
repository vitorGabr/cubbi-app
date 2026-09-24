import { describe, expect, it } from 'bun:test';
import { QueryClient, QueryObserver } from '@tanstack/react-query';

import { discardCachedData } from '@/features/auth/services/discard-cached-data';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

describe('discardCachedData', () => {
  it('mantém a tela aberta carregando quando o cache some no meio de uma busca', async () => {
    const queryClient = createClient();
    let calls = 0;
    const observer = new QueryObserver(queryClient, {
      queryKey: ['nodes', 'roots'],
      queryFn: async () => {
        await wait(20);
        calls += 1;
        return `roots-${calls}`;
      },
    });
    const unsubscribe = observer.subscribe(() => {});

    await wait(5);
    discardCachedData(queryClient);
    await wait(80);

    expect(observer.getCurrentResult()).toMatchObject({
      status: 'success',
      fetchStatus: 'idle',
      data: 'roots-2',
    });
    unsubscribe();
  });

  it('apaga os dados que ninguém está vendo', () => {
    const queryClient = createClient();
    queryClient.setQueryData(['nodes', 'detail', 'node-a'], { title: 'Chaves' });

    discardCachedData(queryClient);

    expect(queryClient.getQueryData(['nodes', 'detail', 'node-a'])).toBeUndefined();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });
});
