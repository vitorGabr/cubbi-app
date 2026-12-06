import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type SearchBarProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  onClear?: () => void;
  size?: 'md' | 'lg';
  className?: string;
};

export function SearchBar({
  value,
  onClear,
  size = 'lg',
  className,
  onFocus,
  onBlur,
  ...props
}: SearchBarProps) {
  const { t } = useTranslation('ui');
  const [focused, setFocused] = useState(false);
  const showClear = !!value && !!onClear;

  return (
    <View
      className={cn(
        'flex-row items-center gap-2.5 rounded-full border bg-input px-4.5',
        size === 'lg' ? 'h-14' : 'h-12',
        focused ? 'border-primary' : 'border-border',
        className,
      )}>
      <AppIcon
        colorClassName={focused ? 'accent-foreground' : 'accent-muted-foreground'}
        name="search"
        size={20}
      />
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColorClassName="accent-muted-foreground"
        returnKeyType="search"
        value={value}
        className={cn(
          'h-full flex-1 p-0 font-sans text-foreground',
          size === 'lg' ? 'text-base' : 'text-subhead',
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
          accessibilityLabel={t('searchBar.clear')}
          accessibilityRole="button"
          className="h-6 w-6 items-center justify-center rounded-full bg-secondary"
          hitSlop={8}
          onPress={onClear}>
          <AppIcon colorClassName="accent-foreground" name="close" size={13} strokeWidth={2.4} />
        </Pressable>
      ) : null}
    </View>
  );
}
