import { useQuery } from '@tanstack/react-query';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { SocialButton } from '@/features/auth/components/social-button';

type AppleSignInButtonProps = {
  pending?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export function AppleSignInButton({ pending, disabled, onPress }: AppleSignInButtonProps) {
  const { t } = useTranslation(['auth']);
  const { data: show } = useQuery({
    queryKey: ['apple-auth-available'],
    queryFn: () => AppleAuthentication.isAvailableAsync(),
  });

  if (show === false || Platform.OS !== 'ios') return null;
  return (
    <SocialButton
      disabled={disabled}
      label={t('auth:signIn.continueWithApple')}
      pending={pending}
      provider="apple"
      onPress={onPress}
    />
  );
}
