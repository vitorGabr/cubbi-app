import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

type AppleSignInButtonProps = { disabled?: boolean; onPress: () => void };

export function AppleSignInButton({ disabled, onPress }: AppleSignInButtonProps) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let mounted = true;
    void AppleAuthentication.isAvailableAsync()
      .then((value) => {
        if (mounted) setAvailable(value);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);
  if (!available) return null;
  return (
    <View
      pointerEvents={disabled ? 'none' : 'auto'}
      className={disabled ? 'opacity-50' : undefined}>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={12}
        style={{ width: '100%', height: 48 }}
        accessibilityState={{ disabled: Boolean(disabled) }}
        onPress={onPress}
      />
    </View>
  );
}
