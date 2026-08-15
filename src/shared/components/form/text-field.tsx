import { useState } from 'react';
import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';
import { firstFormError } from '@/shared/lib/form-errors';

type TextFieldProps = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  label: string;
  hint?: string;
  containerClassName?: string;
};

export function TextField({
  label,
  hint,
  multiline,
  containerClassName,
  onBlur,
  onFocus,
  style,
  ...props
}: TextFieldProps) {
  const field = useFieldContext<string>();
  const [focused, setFocused] = useState(false);
  const error = firstFormError(field.state.meta.errors);

  return (
    <View className={cn('gap-2', containerClassName)}>
      <Text className="font-sans-bold text-[13px] text-muted-foreground">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityState={{ disabled: props.editable === false }}
        className={cn(
          'w-full rounded-md bg-white px-4 font-sans text-base leading-0 text-foreground',
          multiline ? 'min-h-16 py-3.5' : 'h-13',
          error
            ? 'border-[1.5px] border-destructive'
            : focused
              ? 'border-[1.5px] border-primary'
              : 'border border-border',
        )}
        multiline={multiline}
        placeholderTextColor={colors.mutedForeground3}
        style={style}
        value={field.state.value}
        onChangeText={field.setValue}
        onBlur={(event) => {
          field.handleBlur();
          setFocused(false);
          onBlur?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        {...props}
      />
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
