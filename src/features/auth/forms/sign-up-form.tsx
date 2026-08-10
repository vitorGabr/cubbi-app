import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signUpSchema } from '@/features/auth/schemas/auth.schema';
import { signUpWithEmail } from '@/features/auth/services/auth.service';
import { FormError, useAppForm } from '@/shared/components/form';

export function SignUpForm() {
  const { refreshSession } = useAuthSession();
  const [serverError, setServerError] = useState<string>();
  const form = useAppForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    validators: {
      onSubmit: signUpSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        await signUpWithEmail({ name: value.name, email: value.email, password: value.password });
        await refreshSession();
        router.replace('/');
      } catch (error) {
        setServerError(error instanceof Error ? error.message : 'Não foi possível criar a conta.');
      }
    },
  });

  return (
    <View className="gap-5">
      <View className="gap-1.5">
        <Text className="font-jakarta-extrabold text-[22px] leading-7 text-ink">
          Crie sua conta
        </Text>
        <Text className="font-jakarta text-xs leading-[18px] text-muted">
          Comece a organizar sua casa e encontre qualquer item em segundos.
        </Text>
      </View>

      <View className="gap-4">
        <form.AppField name="name">
          {(field) => (
            <field.TextField
              autoComplete="name"
              label="Nome"
              placeholder="Como podemos chamar você?"
            />
          )}
        </form.AppField>
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              label="E-mail"
              placeholder="voce@exemplo.com"
            />
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.TextField
              autoComplete="new-password"
              label="Senha"
              placeholder="Pelo menos 8 caracteres"
              secureTextEntry
            />
          )}
        </form.AppField>
        <form.AppField name="confirmPassword">
          {(field) => (
            <field.TextField
              autoComplete="new-password"
              label="Confirme a senha"
              placeholder="Digite a senha novamente"
              returnKeyType="done"
              secureTextEntry
              onSubmitEditing={() => void form.handleSubmit()}
            />
          )}
        </form.AppField>
      </View>

      <FormError message={serverError} />

      <form.AppForm>
        <form.SubmitButton label="Criar conta" size="md" />
      </form.AppForm>
    </View>
  );
}
