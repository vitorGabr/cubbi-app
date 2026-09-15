import { describe, expect, it } from 'bun:test';

import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';

describe('chave de cache da miniatura', () => {
  it('muda quando a capa muda e ignora a assinatura que muda a cada resposta', () => {
    const base = 'https://account.r2.cloudflarestorage.com/onde-ta/nodes/node-1/images';

    expect(thumbnailCacheKey(`${base}/capa-antiga?X-Amz-Signature=aaa`)).toBe('thumb-capa-antiga');
    expect(thumbnailCacheKey(`${base}/capa-antiga?X-Amz-Signature=bbb`)).toBe('thumb-capa-antiga');
    expect(thumbnailCacheKey(`${base}/capa-nova?X-Amz-Signature=aaa`)).toBe('thumb-capa-nova');
  });
});
