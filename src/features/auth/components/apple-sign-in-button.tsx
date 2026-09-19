import { cn } from '@/shared/lib/cn';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform, View } from 'react-native';

type AppleSignInButtonProps = {
  disabled?: boolean;
  layout?: 'full' | 'compact';
  onPress: () => void;
};

export function AppleSignInButton({ disabled, layout = 'full', onPress }: AppleSignInButtonProps) {
  if (Platform.OS !== 'ios') return null;
  const isFull = layout === 'full';

  return (
    <View
      className={cn(isFull ? 'w-full' : 'flex-1', disabled && 'opacity-50')}
      pointerEvents={disabled ? 'none' : 'auto'}>
      <AppleAuthentication.AppleAuthenticationButton
        accessibilityState={{ disabled: Boolean(disabled) }}
        buttonStyle={
          isFull
            ? AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            : AppleAuthentication.AppleAuthenticationButtonStyle.WHITE_OUTLINE
        }
        buttonType={
          isFull
            ? AppleAuthentication.AppleAuthenticationButtonType.CONTINUE
            : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
        }
        cornerRadius={16}
        style={{ width: '100%', height: isFull ? 56 : 54 }}
        onPress={onPress}
      />
    </View>
  );
}
