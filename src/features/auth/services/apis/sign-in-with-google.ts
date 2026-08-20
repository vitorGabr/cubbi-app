import { AuthRequestError, authErrorMessage } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

export async function signInWithGoogle(): Promise<boolean> {
  const result = await authClient.signIn.social({
    provider: 'google',
    callbackURL: '/sign-in',
    errorCallbackURL: '/sign-in',
  });

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message));
  }

  const { data } = await authClient.getSession();
  return Boolean(data);
}
