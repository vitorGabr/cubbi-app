export class AuthRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = AuthRequestError.name;
  }
}

type AuthFailure = {
  message?: string;
  code?: string;
  status?: number;
};

const TOO_MANY_REQUESTS_STATUS = 429;

const messagesByCode: Record<string, string> = {
  INVALID_OTP: 'Código incorreto. Confira o e-mail e tente de novo.',
  OTP_EXPIRED: 'Este código expirou. Peça um novo para continuar.',
  TOO_MANY_ATTEMPTS: 'Muitas tentativas. Peça um novo código para continuar.',
  INVALID_EMAIL: 'Informe um e-mail válido.',
};

export function authErrorMessage({ message, code, status }: AuthFailure): string {
  const known = code ? messagesByCode[code] : undefined;
  if (known) {
    return known;
  }

  if (status === TOO_MANY_REQUESTS_STATUS) {
    return 'Muitos pedidos em pouco tempo. Aguarde um instante e tente de novo.';
  }

  return message || 'Não foi possível autenticar. Tente novamente.';
}

export function authRequestError(failure: AuthFailure): AuthRequestError {
  return new AuthRequestError(authErrorMessage(failure));
}
