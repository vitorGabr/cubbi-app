import { useTranslation } from 'react-i18next';
import { useState } from 'react';

import { signInWithApple, signInWithGoogle } from '@/features/auth/services/apis';
import { markSignInStarted } from '@/shared/analytics/analytics';

type SocialProvider = 'google' | 'apple';

const providerLabel: Record<SocialProvider, string> = {
  google: 'Google',
  apple: 'Apple',
};

export function useSocialSignIn() {
  const { t } = useTranslation(['auth']);
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string>();

  async function signIn(provider: SocialProvider): Promise<void> {
    if (pending) {
      return;
    }
    setError(undefined);
    setPending(provider);
    markSignInStarted(provider);

    try {
      await (provider === 'google' ? signInWithGoogle() : signInWithApple());
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : t('auth:signIn.socialError', { provider: providerLabel[provider] }),
      );
    }
    setPending(null);
  }

  return {
    pending,
    error,
    clearError: () => setError(undefined),
    signInWithGoogle: () => void signIn('google'),
    signInWithApple: () => void signIn('apple'),
  };
}
