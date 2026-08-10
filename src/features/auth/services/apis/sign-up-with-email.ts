import { AuthRequestError, authErrorMessage } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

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
