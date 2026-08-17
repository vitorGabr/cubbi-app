import { isAxiosError } from 'axios';

import {
  apiErrorCodes,
  type ApiErrorDetail,
  type ApiErrorResponse,
  type ClientErrorCode,
} from '@/shared/types/api-error.types';

export class ApiRequestError extends Error {
  readonly statusCode: number;
  readonly code: ClientErrorCode;
  readonly details?: readonly ApiErrorDetail[];

  constructor(options: {
    statusCode: number;
    code: ClientErrorCode;
    message: string;
    details?: readonly ApiErrorDetail[];
    cause?: unknown;
  }) {
    super(options.message, { cause: options.cause });
    this.name = ApiRequestError.name;
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details;
  }
}

export function normalizeApiError(error: unknown): ApiRequestError {
  if (error instanceof ApiRequestError) {
    return error;
  }
  if (!isAxiosError(error)) {
    return new ApiRequestError({
      statusCode: 0,
      code: 'unknown-error',
      message: 'Não foi possível concluir a operação.',
      cause: error,
    });
  }

  if (!error.response) {
    return new ApiRequestError({
      statusCode: 0,
      code: 'network-error',
      message: 'Sem conexão com o servidor. Verifique sua internet e tente novamente.',
      cause: error,
    });
  }

  const data = error.response.data;

  if (isApiErrorResponse(data)) {
    return new ApiRequestError({
      statusCode: data.statusCode,
      code: data.code,
      message: data.message,
      details: data.details,
      cause: error,
    });
  }

  return new ApiRequestError({
    statusCode: error.response.status,
    code: error.response.status === 401 ? 'unauthorized' : 'request-error',
    message:
      error.response.status >= 500
        ? 'O servidor encontrou um problema. Tente novamente em instantes.'
        : 'Não foi possível concluir a operação.',
    cause: error,
  });
}

export function getApiErrorMessage(error: unknown): string {
  const normalized = normalizeApiError(error);

  if (normalized.code === 'plan-limit-exceeded') {
    return planLimitMessage(normalized.details);
  }

  const messages: Partial<Record<ClientErrorCode, string>> = {
    forbidden: 'Você não tem permissão para realizar esta ação.',
    'invalid-node-image': 'Escolha uma imagem AVIF, JPEG, PNG ou WebP de até 10 MB.',
    'invalid-parent': 'O destino escolhido não pode receber este item.',
    'network-error': normalized.message,
    'node-cycle-detected': 'Não é possível mover um item para dentro dele mesmo.',
    'node-image-upload-incomplete': 'A foto não terminou de enviar. Tente novamente.',
    'node-not-archived': 'Este item não está na lixeira.',
    'node-not-found': 'Não encontramos este item.',
    'parent-archived': 'O destino escolhido está na lixeira. Restaure-o antes de mover.',
    unauthorized: 'Sua sessão expirou. Entre novamente.',
    'user-not-found': 'Não encontramos esta conta.',
    'validation-error': 'Revise os dados informados e tente novamente.',
  };

  return messages[normalized.code] ?? normalized.message;
}

/**
 * O `message` do servidor vem em inglês e cru ("The current plan allows up to 1 inventories"), então
 * a tradução sai do `details[].field`. `inventories` é o nome do contrato para os nodes do topo.
 */
function planLimitMessage(details: readonly ApiErrorDetail[] | undefined): string {
  const messages: Record<string, string> = {
    images: 'Você atingiu o limite de fotos do seu plano.',
    imagesPerNode: 'Você atingiu o limite de fotos por item do seu plano.',
    inventories:
      'Você atingiu o limite de espaços do seu plano. Guarde este item dentro de um espaço que já existe ou libere um.',
    nodes: 'Você atingiu o limite de itens do seu plano.',
    storageBytes: 'Você atingiu o limite de armazenamento do seu plano.',
  };
  const field = details?.find((detail) => detail.field && detail.field in messages)?.field;

  return `${field ? messages[field] : 'Você atingiu um limite do seu plano.'} Veja sua assinatura para liberar mais.`;
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.statusCode === 'number' &&
    typeof value.code === 'string' &&
    apiErrorCodes.some((code) => code === value.code) &&
    typeof value.message === 'string' &&
    typeof value.path === 'string' &&
    typeof value.timestamp === 'string' &&
    (value.details === undefined ||
      (Array.isArray(value.details) && value.details.every(isApiErrorDetail)))
  );
}

function isApiErrorDetail(value: unknown): value is ApiErrorDetail {
  return (
    isRecord(value) &&
    typeof value.message === 'string' &&
    (value.field === undefined || typeof value.field === 'string')
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
