import { cn } from '@/shared/lib/cn';
import { useQuery } from '@tanstack/react-query';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform, View } from 'react-native';

type AppleSignInButtonProps = {
  disabled?: boolean;
  onPress: () => void;
};

export function AppleSignInButton({ disabled, onPress }: AppleSignInButtonProps) {
  const { data: show } = useQuery({
    queryKey: ['apple-auth-available'],
    queryFn: () => AppleAuthentication.isAvailableAsync(),
  });

  if (show === false || Platform.OS !== 'ios') return null;
  return (
    <View
      className={cn('w-full', disabled && 'opacity-50')}
      pointerEvents={disabled ? 'none' : 'auto'}>
      <AppleAuthentication.AppleAuthenticationButton
        accessibilityState={{ disabled: Boolean(disabled) }}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE_OUTLINE}
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        cornerRadius={16}
        style={{ width: '100%', height: 56 }}
        onPress={onPress}
      />
    </View>
  );
}
