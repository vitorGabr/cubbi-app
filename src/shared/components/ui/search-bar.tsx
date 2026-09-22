import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { NavIcon } from '@/shared/components/ui/nav-icon';
import { cn } from '@/shared/lib/cn';

const SEARCH_ICON_SIZE = 32;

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
        'flex-row items-center gap-3 rounded-lg border-[1.5px] bg-secondary px-4',
        size === 'lg' ? 'h-13' : 'h-12 rounded-md',
        focused ? 'border-primary' : 'border-transparent',
        className,
      )}>
      <NavIcon
        name="search"
        size={SEARCH_ICON_SIZE}
        tintColorClassName={focused ? 'accent-foreground' : 'accent-muted-foreground-2'}
      />
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColorClassName="accent-muted-foreground-2"
        returnKeyType="search"
        value={value}
        className={cn(
          'h-full flex-1 p-0 font-sans-medium text-foreground',
          size === 'lg' ? 'text-body' : 'text-subhead',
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
          className="h-6 w-6 items-center justify-center rounded-full bg-border-strong"
          hitSlop={8}
          onPress={onClear}>
          <AppIcon colorClassName="accent-card" name="close" size={12} strokeWidth={3} />
        </Pressable>
      ) : null}
    </View>
  );
}
