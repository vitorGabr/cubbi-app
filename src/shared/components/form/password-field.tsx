import { useState } from 'react';
import { Pressable } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Input, type InputProps } from '@/shared/components/ui/input';
import { PasswordStrength } from '@/shared/components/ui/password-strength';
import { colors } from '@/shared/design/theme';
import { firstFormError } from '@/shared/lib/form-errors';

type PasswordFieldProps = Omit<
  InputProps,
  'value' | 'onChangeText' | 'errorMessage' | 'secureTextEntry' | 'multiline' | 'trailing'
> & {
  label: string;
  /** Mostra a régua de força abaixo do campo (criar conta, nova senha). */
  strength?: boolean;
};

export function PasswordField({
  label,
  strength = false,
  onBlur,
  disabled,
  ...props
}: PasswordFieldProps) {
  const field = useFieldContext<string>();
  const [visible, setVisible] = useState(false);
  const error = firstFormError(field.state.meta.errors);

  return (
    <>
      <Input
        autoCapitalize="none"
        autoCorrect={false}
        disabled={disabled}
        errorMessage={error}
        icon="lock"
        label={label}
        secureTextEntry={!visible}
        value={field.state.value}
        trailing={
          <Pressable
            accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            disabled={disabled}
            hitSlop={8}
            onPress={() => setVisible((current) => !current)}>
            <AppIcon color={colors.mutedForeground} name={visible ? 'eye-off' : 'eye'} size={22} />
          </Pressable>
        }
        onChangeText={field.handleChange}
        onBlur={(event) => {
          field.handleBlur();
          onBlur?.(event);
        }}
        {...props}
      />
      {strength ? <PasswordStrength password={field.state.value} /> : null}
    </>
  );
}
