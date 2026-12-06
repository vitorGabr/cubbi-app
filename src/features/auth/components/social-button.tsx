import { Pressable, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

import { Spinner } from '@/shared/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

type SocialProvider = 'google' | 'apple';

type SocialButtonProps = {
  provider: SocialProvider;
  label: string;
  pending?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

const containerClasses: Record<SocialProvider, string> = {
  google: 'bg-foreground active:opacity-90',
  apple: 'border border-border bg-card active:bg-secondary',
};

const labelClasses: Record<SocialProvider, string> = {
  google: 'text-background',
  apple: 'text-foreground',
};

export function SocialButton({ provider, label, pending, disabled, onPress }: SocialButtonProps) {
  const isDisabled = disabled || pending;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: pending, disabled: isDisabled }}
      className={cn(
        'h-14 flex-row items-center justify-center gap-2.5 rounded-full px-6',
        containerClasses[provider],
        isDisabled && 'opacity-50',
      )}
      disabled={isDisabled}
      onPress={onPress}>
      {pending ? (
        <Spinner
          colorClassName={provider === 'google' ? 'accent-background' : 'accent-muted-foreground'}
          size="sm"
        />
      ) : provider === 'google' ? (
        <GoogleGlyph />
      ) : (
        <AppleGlyph />
      )}
      <Text
        className={cn('font-sans-semibold text-base', labelClasses[provider])}
        numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function AppleGlyph({ size = 20 }: { size?: number }) {
  const foregroundColor = useCSSVariable('--color-foreground') as string;

  return (
    <Svg height={size} viewBox="0 0 24 24" width={size}>
      <Path
        d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
        fill={foregroundColor}
      />
    </Svg>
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
