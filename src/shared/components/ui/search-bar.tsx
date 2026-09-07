import { useState } from 'react';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type SearchBarProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  onClear?: () => void;
  size?: 'md' | 'lg';
  className?: string;
};

// `lg` é a barra da Home (52pt); `md` a de dentro dos sheets (48pt).
export function SearchBar({
  value,
  onClear,
  size = 'lg',
  className,
  onFocus,
  onBlur,
  ...props
}: SearchBarProps) {
  const [focused, setFocused] = useState(false);
  const showClear = !!value && !!onClear;

  return (
    <View
      className={cn(
        'flex-row items-center gap-3 rounded-lg border-[1.5px] bg-input px-4',
        size === 'lg' ? 'h-[52px]' : 'h-12 rounded-md',
        focused ? 'border-primary' : 'border-transparent',
        className,
      )}>
      <AppIcon
        color={focused ? colors.foreground : colors.mutedForeground2}
        name="search"
        size={22}
      />
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={colors.mutedForeground2}
        returnKeyType="search"
        value={value}
        className={cn(
          'h-full flex-1 p-0 font-sans-medium text-foreground',
          size === 'lg' ? 'text-[17px]' : 'text-[15px]',
        )}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        {...props}
      />
      {showClear ? (
        <Pressable
          accessibilityLabel="Limpar busca"
          accessibilityRole="button"
          className="h-6 w-6 items-center justify-center rounded-full bg-border-strong"
          hitSlop={8}
          onPress={onClear}>
          <AppIcon color={colors.card} name="close" size={12} strokeWidth={3} />
        </Pressable>
      ) : null}
    </View>
  );
}
