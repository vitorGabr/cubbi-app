import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

import { authRequestError } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';
import { t } from '@/shared/i18n/translate';

export async function signInWithApple(): Promise<void> {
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
      throw new Error(t('auth:errors.appleMissingData'));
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
      throw authRequestError(result.error);
    }
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ERR_REQUEST_CANCELED'
    )
      return;
    throw error;
  }
}
