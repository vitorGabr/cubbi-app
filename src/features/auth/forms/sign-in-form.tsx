import { useState } from 'react';
import { View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signInSchema } from '@/features/auth/schemas/auth.schema';
import { signInWithEmail } from '@/features/auth/services/apis';
import { FormError, useAppForm } from '@/shared/components/form';

export function SignInForm() {
  const { refreshSession } = useAuthSession();
  const [serverError, setServerError] = useState<string>();
  const form = useAppForm({
    defaultValues: {
      email: '',
      password: '',
    },
    validators: {
      onSubmit: signInSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        await signInWithEmail(value);
        await refreshSession();
      } catch (error) {
        setServerError(error instanceof Error ? error.message : 'Não foi possível entrar.');
      }
    },
  });

  return (
    <View className="gap-3 pt-2">
      <form.AppField name="email">
        {(field) => (
          <field.TextField
            autoCapitalize="none"
            autoComplete="email"
            autoFocus
            icon="email"
            keyboardType="email-address"
            label="E-mail"
            placeholder="voce@exemplo.com"
            returnKeyType="next"
          />
        )}
      </form.AppField>

      <form.AppField name="password">
        {(field) => (
          <field.PasswordField
            autoComplete="current-password"
            label="Senha"
            placeholder="Sua senha"
            returnKeyType="done"
            onSubmitEditing={() => void form.handleSubmit()}
          />
        )}
      </form.AppField>

      <FormError message={serverError} />

      <form.AppForm>
        <View className="pt-2">
          <form.SubmitButton label="Entrar" />
        </View>
      </form.AppForm>
    </View>
  );
}
