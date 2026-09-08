import { type PropsWithChildren, type ReactNode, useState } from 'react';
import { Pressable, Text, TextInput, type TextInputProps, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

export type InputProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label?: string;

  icon?: AppIconName;

  leading?: ReactNode;

  trailing?: ReactNode;
  hint?: string;
  errorMessage?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;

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

  return (
    <InputFrame disabled={disabled} errorMessage={errorMessage} hint={hint} onPress={onPress}>
      <InputField
        className={className}
        disabled={disabled}
        focused={focused}
        icon={icon}
        inputClassName={inputClassName}
        invalid={invalid}
        isEditable={isEditable}
        label={label}
        leading={leading}
        multiline={multiline}
        props={props}
        trailing={trailing}
        value={props.value}
        onBlur={onBlur}
        onFocus={onFocus}
        onPress={onPress}
        onSetFocused={setFocused}
      />
    </InputFrame>
  );
}

type InputFieldProps = {
  className?: string;
  disabled: boolean;
  focused: boolean;
  icon?: AppIconName;
  inputClassName?: string;
  invalid: boolean;
  isEditable: boolean;
  label?: string;
  leading?: ReactNode;
  multiline?: boolean;
  props: Omit<TextInputProps, 'style' | 'placeholderTextColor'>;
  trailing?: ReactNode;
  value: TextInputProps['value'];
  onBlur?: TextInputProps['onBlur'];
  onFocus?: TextInputProps['onFocus'];
  onPress?: () => void;
  onSetFocused: (focused: boolean) => void;
};

function InputField({
  className,
  disabled,
  focused,
  icon,
  inputClassName,
  invalid,
  isEditable,
  label,
  leading,
  multiline,
  props,
  trailing,
  value,
  onBlur,
  onFocus,
  onPress,
  onSetFocused,
}: InputFieldProps) {
  return (
    <View className={inputContainerClassName({ className, disabled, focused, invalid, multiline })}>
      <InputLeading icon={icon} leading={leading} multiline={multiline} />
      <View className="min-w-0 flex-1 justify-center">
        <InputLabel label={label} />
        <InputControl
          inputClassName={inputClassName}
          isEditable={isEditable}
          multiline={multiline}
          props={props}
          value={value}
          onBlur={onBlur}
          onFocus={onFocus}
          onPress={onPress}
          onSetFocused={onSetFocused}
        />
      </View>
      {trailing}
    </View>
  );
}

function inputContainerClassName({
  className,
  disabled,
  focused,
  invalid,
  multiline,
}: Pick<InputFieldProps, 'className' | 'disabled' | 'focused' | 'invalid' | 'multiline'>): string {
  return cn(
    'flex-row gap-3 rounded-lg border-[1.5px] bg-input px-3.5',
    multiline ? 'min-h-[120px] items-start py-3.5' : 'min-h-[58px] items-center',
    invalid ? 'border-destructive' : focused ? 'border-primary' : 'border-transparent',
    disabled && 'opacity-60',
    className,
  );
}

function InputLeading({
  icon,
  leading,
  multiline,
}: Pick<InputFieldProps, 'icon' | 'leading' | 'multiline'>) {
  if (leading) return leading;
  if (!icon) return null;
  return (
    <View className={cn(multiline && 'pt-0.5')}>
      <AppIcon color={colors.mutedForeground} name={icon} size={22} />
    </View>
  );
}

function InputLabel({ label }: Pick<InputFieldProps, 'label'>) {
  if (!label) return null;
  return (
    <Text className="font-sans-semibold text-[12px] leading-4 text-muted-foreground">{label}</Text>
  );
}

function InputControl({
  inputClassName,
  isEditable,
  multiline,
  props,
  value,
  onBlur,
  onFocus,
  onPress,
  onSetFocused,
}: Pick<
  InputFieldProps,
  | 'inputClassName'
  | 'isEditable'
  | 'multiline'
  | 'props'
  | 'value'
  | 'onBlur'
  | 'onFocus'
  | 'onPress'
  | 'onSetFocused'
>) {
  if (onPress) {
    return (
      <Text
        className={cn(
          'h-[22px] font-sans-semibold text-[16px] leading-[22px]',
          value ? 'text-foreground' : 'text-muted-foreground-2',
          inputClassName,
        )}
        numberOfLines={1}>
        {value || props.placeholder}
      </Text>
    );
  }
  return (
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
        onSetFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        onSetFocused(false);
        onBlur?.(event);
      }}
      {...props}
    />
  );
}

type InputFrameProps = PropsWithChildren<{
  disabled: boolean;
  errorMessage?: string;
  hint?: string;
  onPress?: () => void;
}>;

function InputFrame({ children, disabled, errorMessage, hint, onPress }: InputFrameProps) {
  return (
    <View className="gap-1.5">
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}>
          {children}
        </Pressable>
      ) : (
        children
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
