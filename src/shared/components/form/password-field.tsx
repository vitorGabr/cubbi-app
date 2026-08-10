import { useState } from 'react';
import { Pressable, Text, TextInput, type TextInputProps, View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';
import { firstFormError } from '@/shared/lib/form-errors';

type PasswordFieldProps = Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'secureTextEntry' | 'multiline'
> & {
  label: string;
  hint?: string;
  containerClassName?: string;
};

export function PasswordField({
  label,
  hint,
  containerClassName,
  onBlur,
  onFocus,
  ...props
}: PasswordFieldProps) {
  const field = useFieldContext<string>();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const error = firstFormError(field.state.meta.errors);
  const disabled = props.editable === false;

  return (
    <View className={cn('gap-2', containerClassName)}>
      <Text className="font-jakarta-bold text-[13px] text-label">{label}</Text>
      <View className="justify-center">
        <TextInput
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          autoCapitalize="none"
          autoCorrect={false}
          className={cn(
            'h-[52px] w-full rounded-input bg-white py-3 pl-4 pr-12 font-jakarta text-base text-ink',
            error
              ? 'border-[1.5px] border-danger'
              : focused
                ? 'border-[1.5px] border-brand'
                : 'border border-line',
          )}
          placeholderTextColor={colors.subtle}
          secureTextEntry={!visible}
          textAlignVertical="center"
          value={field.state.value}
          onBlur={(event) => {
            setFocused(false);
            field.handleBlur();
            onBlur?.(event);
          }}
          onChangeText={field.handleChange}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          {...props}
        />
        <Pressable
          accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          className="absolute right-1 h-11 w-11 items-center justify-center"
          disabled={disabled}
          hitSlop={8}
          onPress={() => setVisible((current) => !current)}>
          <AppIcon color={colors.muted} name={visible ? 'eye-off' : 'eye'} size={20} />
        </Pressable>
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="font-jakarta-medium text-[13px] text-danger">
          {error}
        </Text>
      ) : hint ? (
        <Text className="font-jakarta text-xs leading-[18px] text-muted">{hint}</Text>
      ) : null}
    </View>
  );
}
