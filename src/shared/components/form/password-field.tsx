import { Input, type InputProps } from 'panelui-native/components/input';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';
import { firstFormError } from '@/shared/lib/form-errors';

type PasswordFieldProps = Omit<
  InputProps,
  | 'value'
  | 'onChangeText'
  | 'label'
  | 'description'
  | 'errorMessage'
  | 'secureTextEntry'
  | 'multiline'
  | 'endContent'
> & {
  label: string;
  hint?: string;
};

const singleLineText = { includeFontPadding: false, textAlignVertical: 'center' } as const;

export function PasswordField({ label, hint, className, onBlur, ...props }: PasswordFieldProps) {
  const field = useFieldContext<string>();
  const [visible, setVisible] = useState(false);
  const error = firstFormError(field.state.meta.errors);
  const disabled = props.disabled ?? props.editable === false;

  return (
    <Input
      autoCapitalize="none"
      autoCorrect={false}
      description={hint}
      errorMessage={error}
      label={label}
      secureTextEntry={!visible}
      size="lg"
      value={field.state.value}
      className={cn('bg-card', className)}
      style={singleLineText}
      endContent={
        <Pressable
          accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          hitSlop={8}
          onPress={() => setVisible((current) => !current)}>
          <AppIcon name={visible ? 'eye-off' : 'eye'} size={20} />
        </Pressable>
      }
      onChangeText={field.handleChange}
      onBlur={(event) => {
        field.handleBlur();
        onBlur?.(event);
      }}
      {...props}
    />
  );
}
