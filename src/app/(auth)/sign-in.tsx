import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text, View } from 'react-native';

import { AppleSignInButton } from '@/features/auth/components/apple-sign-in-button';
import { SocialButton } from '@/features/auth/components/social-button';
import { useSocialSignIn } from '@/features/auth/hooks/use-social-sign-in';
import { FormError } from '@/shared/components/form';
import { AppIconTile } from '@/shared/components/ui/brand-mark';
import { Button } from '@/shared/components/ui/button';
import { Divider } from '@/shared/components/ui/divider';
import { Screen } from '@/shared/components/ui/screen';

export default function SignInScreen() {
  const social = useSocialSignIn();

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <View className="items-center gap-2 pt-14">
        <AppIconTile transparent size={110} />
        <Text className="mt-4 text-center font-sans-extrabold text-[28px] leading-8 tracking-[-0.8px] text-foreground">
          Bem-vindo de volta
        </Text>
        <Text className="text-center font-sans text-[15px] text-muted-foreground">
          Entre em segundos para ver onde tá tudo.
        </Text>
      </View>

      <View className="gap-3 pt-11">
        <SocialButton
          disabled={social.pending === 'apple'}
          label="Continuar com Google"
          pending={social.pending === 'google'}
          provider="google"
          onPress={social.signInWithGoogle}
        />
        <AppleSignInButton disabled={social.pending !== null} onPress={social.signInWithApple} />
        <Divider className="py-2.5" label="ou" />
        <Button
          disabled={social.pending !== null}
          icon="email"
          label="Entrar com e-mail e senha"
          variant="secondary"
          onPress={() => router.push('/sign-in-email')}
        />
        <FormError message={social.error} />
      </View>

      <View className="flex-1" />

      <View className="flex-row flex-wrap items-center justify-center gap-1 pb-4">
        <Text className="font-sans text-[15px] text-muted-foreground">Ainda não tem conta?</Text>
        <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.push('/sign-up')}>
          <Text className="font-sans-bold text-[15px] text-primary">Criar conta</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
