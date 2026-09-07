import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Spinner } from '@/shared/components/ui/spinner';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type SocialButtonProps = {
  label: string;
  provider: 'google';
  /** `full` é a linha inteira do login; `compact` a metade da largura no cadastro. */
  layout?: 'full' | 'compact';
  pending?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export function SocialButton({
  label,
  provider,
  layout = 'full',
  pending,
  disabled,
  onPress,
}: SocialButtonProps) {
  const isDisabled = disabled || pending;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: pending, disabled: isDisabled }}
      className={cn(
        'flex-row items-center justify-center gap-3 rounded-lg border-[1.5px] bg-card active:bg-secondary',
        layout === 'full' ? 'h-14 border-border-strong px-4' : 'h-[54px] flex-1 border-border px-3',
        isDisabled && 'opacity-50',
      )}
      disabled={isDisabled}
      onPress={onPress}>
      {pending ? (
        <Spinner color={colors.mutedForeground} size="sm" />
      ) : (
        provider === 'google' && <GoogleGlyph />
      )}
      <Text
        className={cn(
          'font-sans-bold text-foreground',
          layout === 'full' ? 'text-[16px]' : 'text-[15px]',
        )}
        numberOfLines={1}>
        {label}
      </Text>
      {/* Compensa o glifo para o rótulo ficar centralizado. */}
      <View className="w-0" />
    </Pressable>
  );
}

function GoogleGlyph({ size = 22 }: { size?: number }) {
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
