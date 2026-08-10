import { describe, expect, it } from 'bun:test';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import { normalizeApiError } from '@/shared/services/api-error';

describe('normalizeApiError', () => {
  it('preserva o contrato estruturado retornado pela API', () => {
    const response: AxiosResponse = {
      data: {
        statusCode: 409,
        code: 'parent-archived',
        message: 'The selected parent is in the trash',
        path: '/nodes/example/move',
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
    expect(normalized.code).toBe('parent-archived');
    expect(normalized.message).toBe('The selected parent is in the trash');
  });

  it('normaliza falhas sem resposta como erro de conexão', () => {
    const normalized = normalizeApiError(new AxiosError('Network Error', 'ERR_NETWORK'));

    expect(normalized.statusCode).toBe(0);
    expect(normalized.code).toBe('network-error');
    expect(normalized.message).not.toContain('ERR_NETWORK');
  });
});
