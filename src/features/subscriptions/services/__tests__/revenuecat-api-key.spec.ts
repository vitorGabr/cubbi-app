import { describe, expect, it } from 'bun:test';

import { resolveRevenueCatApiKey } from '@/features/subscriptions/services/revenuecat-api-key';

describe('loja usada nas assinaturas', () => {
  it('não usa a loja de testes em uma versão de produção', () => {
    expect(
      resolveRevenueCatApiKey('ios', false, { revenueCatTestStoreApiKey: 'test_example' }),
    ).toBeUndefined();
    expect(
      resolveRevenueCatApiKey('android', false, { revenueCatTestStoreApiKey: 'test_example' }),
    ).toBeUndefined();
  });
  it('usa a chave da plataforma mesmo quando existe chave de testes', () => {
    expect(
      resolveRevenueCatApiKey('ios', false, {
        revenueCatIosApiKey: 'appl_example',
        revenueCatTestStoreApiKey: 'test_example',
      }),
    ).toBe('appl_example');
  });
  it('recusa uma chave de outra plataforma', () => {
    expect(
      resolveRevenueCatApiKey('ios', false, { revenueCatIosApiKey: 'goog_example' }),
    ).toBeUndefined();
  });
  it('permite a loja de testes somente em desenvolvimento nativo', () => {
    expect(
      resolveRevenueCatApiKey('ios', true, { revenueCatTestStoreApiKey: 'test_example' }),
    ).toBe('test_example');
    expect(
      resolveRevenueCatApiKey('web', true, { revenueCatTestStoreApiKey: 'test_example' }),
    ).toBeUndefined();
  });
});
