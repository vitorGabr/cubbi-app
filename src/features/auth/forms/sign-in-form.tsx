import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { SocialButton } from '@/features/auth/components/social-button';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signInSchema } from '@/features/auth/schemas/auth.schema';
import { signInWithEmail, signInWithGoogle } from '@/features/auth/services/apis';
import { FormError, useAppForm } from '@/shared/components/form';
import { BrandLogo } from '@/shared/components/ui/brand-logo';
import { Divider } from '@/shared/components/ui/divider';

export function SignInForm() {
  const { refreshSession } = useAuthSession();
  const [serverError, setServerError] = useState<string>();
  const [isGooglePending, setIsGooglePending] = useState(false);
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
        router.replace('/');
      } catch (error) {
        setServerError(error instanceof Error ? error.message : 'Não foi possível entrar.');
      }
    },
  });

  async function handleGoogleSignIn(): Promise<void> {
    setServerError(undefined);
    setIsGooglePending(true);

    try {
      const signedIn = await signInWithGoogle();

      if (!signedIn) {
        setServerError('Não foi possível entrar com Google. Tente novamente.');
        return;
      }

      await refreshSession();
      router.replace('/');
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : 'Não foi possível entrar com Google.',
      );
    } finally {
      setIsGooglePending(false);
    }
  }

  return (
    <View className="gap-5">
      <View className="flex-row items-center gap-3">
        <View className="-rotate-6">
          <BrandLogo size={30} />
        </View>
        <Text className="min-w-0 flex-1 font-sans-extrabold text-[22px] leading-7 text-foreground">
          Boas-vindas ao Onde Tá?
        </Text>
      </View>

      <Text className="-mt-2 font-sans text-xs leading-4.5 text-muted-foreground-2">
        Entre com seu e-mail para acessar tudo o que você guardou.
      </Text>

      <View className="gap-4">
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              autoCapitalize="none"
              autoComplete="email"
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
      </View>

      <FormError message={serverError} />

      <form.AppForm>
        <form.SubmitButton disabled={isGooglePending} label="Continuar" size="md" />
      </form.AppForm>

      <Divider label="ou" />

      <SocialButton
        disabled={form.state.isSubmitting}
        label="Continuar com Google"
        pending={isGooglePending}
        provider="google"
        onPress={() => void handleGoogleSignIn()}
      />

      <View className="flex-row flex-wrap items-center justify-center gap-1 pt-1">
        <Text className="font-sans text-[13px] text-muted-foreground-2">
          Ainda não tem uma conta?
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/sign-up', params: { fromSignIn: '1' } })}>
          <Text className="font-sans-bold text-[13px] text-accent-foreground">Cadastre-se</Text>
        </Pressable>
      </View>
    </View>
  );
}
