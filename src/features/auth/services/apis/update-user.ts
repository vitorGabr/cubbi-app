import type { UpdateUserInput } from '@/features/auth/schemas/auth.schema';
import { authRequestError } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

export async function updateUser(input: UpdateUserInput): Promise<void> {
  const result = await authClient.updateUser({ name: input.name });

  if (result.error) {
    throw authRequestError(result.error);
  }
}
