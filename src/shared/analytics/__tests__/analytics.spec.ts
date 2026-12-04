import { afterEach, describe, expect, it, mock } from 'bun:test';

import {
  bindAnalyticsClient,
  bufferAnalyticsUntilReady,
  identify,
  resetAnalytics,
  resetAnalyticsForTests,
  track,
} from '@/shared/analytics/analytics';

afterEach(() => {
  resetAnalyticsForTests();
});

describe('analytics', () => {
  it('ignora eventos enquanto não há cliente nem fila', () => {
    const capture = mock(() => undefined);
    track('app_opened');
    bindAnalyticsClient({ capture, identify: () => undefined, reset: () => undefined });
    expect(capture).not.toHaveBeenCalled();
  });

  it('entrega a fila quando o cliente fica pronto', () => {
    const capture = mock(() => undefined);
    bufferAnalyticsUntilReady();
    track('photo_add_used');
    track('item_created', { origin: 'photo' });
    bindAnalyticsClient({ capture, identify: () => undefined, reset: () => undefined });

    expect(capture).toHaveBeenNthCalledWith(1, 'photo_add_used', undefined);
    expect(capture).toHaveBeenNthCalledWith(2, 'item_created', { origin: 'photo' });
  });

  it('identifica e esquece o usuário pelo cliente', () => {
    const identifyUser = mock(() => undefined);
    const reset = mock(() => undefined);
    bindAnalyticsClient({ capture: () => undefined, identify: identifyUser, reset });

    identify('user-1', { email: 'a@b.com' });
    resetAnalytics();

    expect(identifyUser).toHaveBeenCalledWith('user-1', { email: 'a@b.com' });
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
