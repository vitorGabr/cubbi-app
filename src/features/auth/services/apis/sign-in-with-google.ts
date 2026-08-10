import { AuthRequestError, authErrorMessage } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

export async function signInWithGoogle(): Promise<void> {
  const result = await authClient.signIn.social({
    provider: 'google',
    callbackURL: '/',
  });

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message));
  }
}
