import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

import { AuthRequestError, authErrorMessage } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

export async function signInWithApple(): Promise<boolean> {
  const nonce = Crypto.randomUUID();
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce,
    });
    if (!credential.identityToken || !credential.authorizationCode) {
      throw new Error('A Apple não retornou os dados necessários. Tente novamente.');
    }
    const result = await authClient.signIn.social({
      provider: 'apple',
      idToken: {
        token: credential.identityToken,
        nonce,
        user: credential.fullName
          ? {
              name: {
                firstName: credential.fullName.givenName ?? undefined,
                lastName: credential.fullName.familyName ?? undefined,
              },
            }
          : undefined,
      },
      additionalData: { authorizationCode: credential.authorizationCode },
    });
    if (result.error) {
      throw new AuthRequestError(authErrorMessage(result.error.message));
    }
    return true;
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ERR_REQUEST_CANCELED'
    )
      return false;
    throw error;
  }
}
