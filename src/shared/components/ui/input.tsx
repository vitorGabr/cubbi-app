import { type ReactNode, useState } from 'react';
import { Pressable, Text, TextInput, type TextInputProps, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

export type InputProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  /** Rótulo pequeno acima do valor, dentro do campo (padrão do design v2). */
  label?: string;
  /** Ícone flat à esquerda. */
  icon?: AppIconName;
  /** Conteúdo à esquerda que substitui `icon` (ex.: ícone 3D). */
  leading?: ReactNode;
  /** Conteúdo à direita (olho da senha, chevron, botão limpar). */
  trailing?: ReactNode;
  hint?: string;
  errorMessage?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  /** Torna o campo inteiro clicável (campos que abrem um seletor). */
  onPress?: () => void;
};

const singleLineStyle = { includeFontPadding: false, textAlignVertical: 'center' } as const;
const multilineStyle = { includeFontPadding: false, textAlignVertical: 'top' } as const;

export function Input({
  label,
  icon,
  leading,
  trailing,
  hint,
  errorMessage,
  disabled = false,
  className,
  inputClassName,
  onPress,
  onFocus,
  onBlur,
  multiline,
  editable,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const isEditable = !disabled && editable !== false && !onPress;
  const invalid = !!errorMessage;

  const field = (
    <View
      className={cn(
        'flex-row gap-3 rounded-lg border-[1.5px] bg-input px-3.5',
        multiline ? 'min-h-[120px] items-start py-3.5' : 'min-h-[58px] items-center',
        invalid ? 'border-destructive' : focused ? 'border-primary' : 'border-transparent',
        disabled && 'opacity-60',
        className,
      )}>
      {leading ??
        (icon ? (
          <View className={cn(multiline && 'pt-0.5')}>
            <AppIcon color={colors.mutedForeground} name={icon} size={22} />
          </View>
        ) : null)}
      <View className="min-w-0 flex-1 justify-center">
        {label ? (
          <Text className="font-sans-semibold text-[12px] leading-4 text-muted-foreground">
            {label}
          </Text>
        ) : null}
        {onPress ? (
          // Campo que abre um seletor: um Text simples garante que o toque chega ao Pressable
          // (um TextInput, mesmo não editável, pode engolir o toque no iOS).
          <Text
            className={cn(
              'h-[22px] font-sans-semibold text-[16px] leading-[22px]',
              props.value ? 'text-foreground' : 'text-muted-foreground-2',
              inputClassName,
            )}
            numberOfLines={1}>
            {props.value || props.placeholder}
          </Text>
        ) : (
          <TextInput
            editable={isEditable}
            multiline={multiline}
            placeholderTextColor={colors.mutedForeground2}
            style={multiline ? multilineStyle : singleLineStyle}
            className={cn(
              'p-0 font-sans-semibold text-[16px] leading-[22px] text-foreground',
              multiline ? 'min-h-[66px]' : 'h-[22px]',
              inputClassName,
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
        )}
      </View>
      {trailing}
    </View>
  );

  return (
    <View className="gap-1.5">
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}>
          {field}
        </Pressable>
      ) : (
        field
      )}
      {errorMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          className="px-1 font-sans-medium text-[13px] text-destructive-foreground">
          {errorMessage}
        </Text>
      ) : hint ? (
        <Text className="px-1 font-sans text-[13px] text-muted-foreground-2">{hint}</Text>
      ) : null}
    </View>
  );
}
