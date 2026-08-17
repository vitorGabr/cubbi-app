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
  style,
  ...props
}: PasswordFieldProps) {
  const field = useFieldContext<string>();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const error = firstFormError(field.state.meta.errors);
  const disabled = props.editable === false;

  return (
    <View className={cn('gap-2', containerClassName)}>
      <Text className="font-sans-bold text-[13px] ios:leading-0 text-muted-foreground">
        {label}
      </Text>
      <View className="justify-center">
        <TextInput
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          autoCapitalize="none"
          autoCorrect={false}
          className={cn(
            'h-13 w-full rounded-md bg-white pl-4 pr-12 font-sans text-base ios:leading-0 text-foreground',
            error
              ? 'border-[1.5px] border-destructive'
              : focused
                ? 'border-[1.5px] border-primary'
                : 'border border-border',
          )}
          placeholderTextColor={colors.mutedForeground3}
          secureTextEntry={!visible}
          style={[{ color: colors.foreground }, style]}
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
          <AppIcon color={colors.mutedForeground2} name={visible ? 'eye-off' : 'eye'} size={20} />
        </Pressable>
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="font-sans-medium text-[13px] text-destructive">
          {error}
        </Text>
      ) : hint ? (
        <Text className="font-sans text-xs leading-4.5 text-muted-foreground-2">{hint}</Text>
      ) : null}
    </View>
  );
}
