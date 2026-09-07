import { Spinner } from 'panelui-native/components/spinner';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { cn } from '@/shared/lib/cn';

type SocialButtonProps = {
  label: string;
  provider: 'google';
  pending?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** Botão de provedor: contorno escuro, ícone à esquerda, rótulo centralizado. */
export function SocialButton({ label, provider, pending, disabled, onPress }: SocialButtonProps) {
  const isDisabled = disabled || pending;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: pending, disabled: isDisabled }}
      className={cn(
        'min-h-12.5 flex-row items-center justify-center rounded-md border-[1.5px] px-4 active:opacity-80',
        isDisabled ? 'border-border bg-muted' : 'border-foreground bg-white',
      )}
      disabled={isDisabled}
      onPress={onPress}>
      <View className="absolute left-4">
        {pending ? (
          <Spinner className="border-border border-t-muted-foreground-3" />
        ) : (
          provider === 'google' && <GoogleGlyph />
        )}
      </View>
      <Text
        className={cn(
          'font-sans-bold text-[15px]',
          isDisabled ? 'text-muted-foreground-3' : 'text-foreground',
        )}>
        {label}
      </Text>
    </Pressable>
  );
}

function GoogleGlyph({ size = 20 }: { size?: number }) {
  return (
    <Svg height={size} viewBox="0 0 24 24" width={size}>
      <Path
        d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.1h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.6z"
        fill="#4285F4"
      />
      <Path
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.9-5l-3.9 3C3.2 21.3 7.3 24 12 24z"
        fill="#34A853"
      />
      <Path
        d="M5.1 14.4c-.3-.7-.4-1.5-.4-2.4s.2-1.7.4-2.4l-3.9-3C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l3.9-3z"
        fill="#FBBC05"
      />
      <Path
        d="M12 4.6c2.3 0 3.8 1 4.7 1.8L20 3.1C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l3.9 3c1-2.9 3.7-5 6.9-5z"
        fill="#EA4335"
      />
    </Svg>
  );
}
