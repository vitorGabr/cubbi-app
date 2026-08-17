import { describe, expect, it } from 'bun:test';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import { getApiErrorMessage, normalizeApiError } from '@/shared/services/api-error';

function apiError(data: unknown, status = 409): AxiosError {
  const response: AxiosResponse = {
    data,
    status,
    statusText: 'Conflict',
    headers: {},
    config: { headers: new AxiosHeaders() },
  };

  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, response);
}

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

describe('getApiErrorMessage', () => {
  it('explica em português qual limite do plano estourou, sem repetir o texto em inglês', () => {
    const message = getApiErrorMessage(
      apiError({
        statusCode: 409,
        code: 'plan-limit-exceeded',
        message: 'Plan limit exceeded',
        path: '/nodes',
        timestamp: '2026-08-17T12:49:01.458Z',
        details: [{ field: 'inventories', message: 'The current plan allows up to 1 inventories' }],
      }),
    );

    expect(message).toContain('limite de espaços');
    expect(message).toContain('assinatura');
    expect(message).not.toContain('Plan limit exceeded');
  });

  it('cai numa mensagem genérica de plano quando o campo do limite é desconhecido', () => {
    const message = getApiErrorMessage(
      apiError({
        statusCode: 409,
        code: 'plan-limit-exceeded',
        message: 'Plan limit exceeded',
        path: '/nodes',
        timestamp: '2026-08-17T12:49:01.458Z',
        details: [{ field: 'algoNovo', message: 'The current plan allows up to 1' }],
      }),
    );

    expect(message).toContain('limite do seu plano');
  });
});
