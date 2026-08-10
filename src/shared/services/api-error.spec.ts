import { describe, expect, it } from 'bun:test';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import { normalizeApiError } from '@/shared/services/api-error';

describe('normalizeApiError', () => {
  it('preserva o contrato estruturado retornado pela API', () => {
    const response: AxiosResponse = {
      data: {
        statusCode: 409,
        code: 'inventory-not-empty',
        message: 'Inventory must be empty before deletion',
        path: '/inventories/example',
        timestamp: '2026-08-09T12:00:00.000Z',
      },
      status: 409,
      statusText: 'Conflict',
      headers: {},
      config: { headers: new AxiosHeaders() },
    };
    const error = new AxiosError(
      'Request failed',
      'ERR_BAD_RESPONSE',
      undefined,
      undefined,
      response,
    );

    const normalized = normalizeApiError(error);

    expect(normalized.statusCode).toBe(409);
    expect(normalized.code).toBe('inventory-not-empty');
    expect(normalized.message).toBe('Inventory must be empty before deletion');
  });

  it('normaliza falhas sem resposta como erro de conexão', () => {
    const normalized = normalizeApiError(new AxiosError('Network Error', 'ERR_NETWORK'));

    expect(normalized.statusCode).toBe(0);
    expect(normalized.code).toBe('network-error');
    expect(normalized.message).not.toContain('ERR_NETWORK');
  });
});
