import { authClient } from '@/features/auth/services/auth-client';

export class AuthRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = AuthRequestError.name;
  }
}

export async function signInWithEmail(input: { email: string; password: string }): Promise<void> {
  const result = await authClient.signIn.email(input);

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message));
  }
}

export async function signUpWithEmail(input: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  const result = await authClient.signUp.email(input);

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message));
  }
}

export async function signInWithGoogle(): Promise<void> {
  const result = await authClient.signIn.social({
    provider: 'google',
    callbackURL: '/',
  });

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message));
  }
}

export async function signOut(): Promise<void> {
  const result = await authClient.signOut();

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message));
  }
}

function authErrorMessage(message: string | undefined): string {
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
