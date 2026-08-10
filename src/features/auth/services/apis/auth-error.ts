export class AuthRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = AuthRequestError.name;
  }
}

export function authErrorMessage(message: string | undefined): string {
  if (!message) {
    return 'Não foi possível autenticar. Tente novamente.';
  }

  const normalized = message.toLowerCase();

  if (normalized.includes('invalid email or password')) {
    return 'E-mail ou senha incorretos.';
  }

  if (normalized.includes('already exists')) {
    return 'Já existe uma conta com este e-mail.';
  }

  return message;
}
