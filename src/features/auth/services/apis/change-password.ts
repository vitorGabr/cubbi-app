import type { ChangePasswordInput } from '@/features/auth/schemas/auth.schema';
import { AuthRequestError, authErrorMessage } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

type ChangePasswordRequest = Pick<
  ChangePasswordInput,
  'currentPassword' | 'newPassword' | 'revokeOtherSessions'
>;

export async function changePassword(input: ChangePasswordRequest): Promise<void> {
  const result = await authClient.changePassword(input);

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message, result.error.code));
  }
}
