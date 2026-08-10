import { useState } from 'react';
import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { colors } from '@/shared/design/theme';
import { classNames } from '@/shared/lib/class-names';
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
  ...props
}: TextFieldProps) {
  const field = useFieldContext<string>();
  const [focused, setFocused] = useState(false);
  const error = firstFormError(field.state.meta.errors);

  return (
    <View className={classNames('gap-2', containerClassName)}>
      <Text className="font-jakarta-bold text-[13px] text-label">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityState={{ disabled: props.editable === false }}
        className={classNames(
          'w-full rounded-input bg-white px-4 font-jakarta text-base text-ink',
          multiline ? 'min-h-16 py-3.5' : 'h-[52px] py-3',
          error
            ? 'border-[1.5px] border-danger'
            : focused
              ? 'border-[1.5px] border-brand'
              : 'border border-line',
        )}
        multiline={multiline}
        placeholderTextColor={colors.subtle}
        textAlignVertical={multiline ? 'top' : 'center'}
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
