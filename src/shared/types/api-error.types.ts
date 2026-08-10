export const apiErrorCodes = [
  'bad-request',
  'conflict',
  'entry-cannot-have-children',
  'entry-cycle-detected',
  'entry-has-children',
  'entry-image-not-found',
  'entry-image-upload-incomplete',
  'forbidden',
  'internal-server-error',
  'invalid-entry-image',
  'invalid-parent',
  'inventory-entry-not-found',
  'inventory-not-empty',
  'inventory-not-found',
  'not-found',
  'request-error',
  'unauthorized',
  'validation-error',
] as const;

export type ApiErrorCode = (typeof apiErrorCodes)[number];

export type ClientErrorCode = ApiErrorCode | 'network-error' | 'unknown-error';

export type ApiErrorDetail = {
  field?: string;
  message: string;
};

export type ApiErrorResponse = {
  statusCode: number;
  code: ApiErrorCode;
  message: string;
  path: string;
  timestamp: string;
  details?: ApiErrorDetail[];
};
