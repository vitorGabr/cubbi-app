export class AuthRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = AuthRequestError.name;
  }
}

export function authErrorMessage(message: string | undefined, code?: string): string {
  if (code === 'INVALID_PASSWORD') {
    return 'A senha atual está incorreta.';
  }

  if (code === 'CREDENTIAL_ACCOUNT_NOT_FOUND') {
    return 'Esta conta não possui senha. Entre usando o provedor conectado.';
  }

  if (code === 'PASSWORD_TOO_SHORT') {
    return 'A nova senha deve ter pelo menos 6 caracteres.';
  }

  if (code === 'PASSWORD_TOO_LONG') {
    return 'A nova senha excede o tamanho máximo permitido.';
  }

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
