import { AuthRequestError, authErrorMessage } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

export async function signOut(): Promise<void> {
  const result = await authClient.signOut();

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message));
  }
}
