import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppleSignInButton } from '@/features/auth/components/apple-sign-in-button';
import { SocialButton } from '@/features/auth/components/social-button';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useSocialSignIn } from '@/features/auth/hooks/use-social-sign-in';
import { signUpSchema } from '@/features/auth/schemas/auth.schema';
import { signUpWithEmail } from '@/features/auth/services/apis';
import { FormError, useAppForm } from '@/shared/components/form';
import { Divider } from '@/shared/components/ui/divider';

export function SignUpForm() {
  const { refreshSession } = useAuthSession();
  const social = useSocialSignIn();
  const [serverError, setServerError] = useState<string>();
  const form = useAppForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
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

  const socialBusy = social.pending !== null;

  return (
    <View className="gap-3 pt-2">
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            autoComplete="name"
            icon="person"
            label="Nome"
            placeholder="Como podemos chamar você?"
            returnKeyType="next"
          />
        )}
      </form.AppField>
      <form.AppField name="email">
        {(field) => (
          <field.TextField
            autoCapitalize="none"
            autoComplete="email"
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
            autoComplete="new-password"
            label="Senha"
            placeholder="Mínimo 8 caracteres"
            returnKeyType="done"
            strength
            onSubmitEditing={() => void form.handleSubmit()}
          />
        )}
      </form.AppField>

      <FormError message={serverError ?? social.error} />

      <form.AppForm>
        <View className="pt-2">
          <form.SubmitButton disabled={socialBusy} label="Criar conta" />
        </View>
      </form.AppForm>

      <Divider className="py-2" label="ou continue com" />

      <View className="flex-row gap-3">
        <SocialButton
          disabled={social.pending === 'apple' || form.state.isSubmitting}
          label="Google"
          layout="compact"
          pending={social.pending === 'google'}
          provider="google"
          onPress={social.signInWithGoogle}
        />
        <AppleSignInButton
          disabled={socialBusy || form.state.isSubmitting}
          layout="compact"
          onPress={social.signInWithApple}
        />
      </View>
    </View>
  );
}
