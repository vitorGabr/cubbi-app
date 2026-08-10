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

  const messages: Partial<Record<ClientErrorCode, string>> = {
    'avatar-upload-incomplete': 'A foto do perfil não terminou de enviar. Tente novamente.',
    'entry-cannot-have-children': 'O destino escolhido não pode guardar outros itens.',
    'entry-cycle-detected': 'Não é possível mover uma pasta para dentro dela mesma.',
    'entry-has-children': 'Remova ou mova os itens guardados aqui antes de excluir.',
    'entry-image-upload-incomplete': 'A foto não terminou de enviar. Tente novamente.',
    forbidden: 'Você não tem permissão para realizar esta ação.',
    'invalid-avatar': 'Escolha uma imagem JPEG, PNG ou WebP de até 2 MB.',
    'invalid-entry-image': 'Escolha uma imagem AVIF, JPEG, PNG ou WebP de até 10 MB.',
    'inventory-not-empty': 'Esvazie este inventário antes de excluí-lo.',
    'network-error': normalized.message,
    unauthorized: 'Sua sessão expirou. Entre novamente.',
    'user-not-found': 'Não encontramos esta conta.',
    'validation-error': 'Revise os dados informados e tente novamente.',
  };

  return messages[normalized.code] ?? normalized.message;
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
