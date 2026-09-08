import { useState } from 'react';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signInWithApple, signInWithGoogle } from '@/features/auth/services/apis';

type SocialProvider = 'google' | 'apple';

const providerLabel: Record<SocialProvider, string> = {
  google: 'Google',
  apple: 'Apple',
};

export function useSocialSignIn() {
  const { refreshSession } = useAuthSession();
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string>();

  async function signIn(provider: SocialProvider): Promise<void> {
    if (pending) {
      return;
    }
    setError(undefined);
    setPending(provider);

    try {
      const signedIn = provider === 'google' ? await signInWithGoogle() : await signInWithApple();
      if (!signedIn) {
        return;
      }
      await refreshSession();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : `Não foi possível entrar com ${providerLabel[provider]}. Tente novamente.`,
      );
    } finally {
      setPending(null);
    }
  }

  return {
    pending,
    error,
    clearError: () => setError(undefined),
    signInWithGoogle: () => void signIn('google'),
    signInWithApple: () => void signIn('apple'),
  };
}
