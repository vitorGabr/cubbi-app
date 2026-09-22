import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppleSignInButton } from '@/features/auth/components/apple-sign-in-button';
import { SocialButton } from '@/features/auth/components/social-button';
import { EmailSignInForm } from '@/features/auth/forms/email-sign-in-form';
import { useSocialSignIn } from '@/features/auth/hooks/use-social-sign-in';
import { FormError } from '@/shared/components/form';
import { AppIconTile } from '@/shared/components/ui/brand-mark';
import { Divider } from '@/shared/components/ui/divider';
import { Icon3D, type Icon3DName } from '@/shared/components/ui/icon-3d';
import { LegalFooter } from '@/shared/components/ui/legal-footer';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';
import { cn } from '@/shared/lib/cn';

type HeroIcon = {
  name: Icon3DName;
  size: number;
  rotation: number;
  position: { top: number; left?: number; right?: number };
};

const HERO_ICONS: HeroIcon[] = [
  { name: 'chave', size: 72, rotation: -14, position: { top: 24, left: 36 } },
  { name: 'fone-de-ouvido', size: 86, rotation: 10, position: { top: 12, right: 44 } },
  { name: 'caixa-aberta', size: 96, rotation: -6, position: { top: 118, left: 150 } },
  { name: 'mala-de-viagem', size: 76, rotation: 12, position: { top: 136, right: 18 } },
  { name: 'livro', size: 60, rotation: 8, position: { top: 70, left: 236 } },
];

const HERO_BACKDROP_RATIO = 0.6;

function SignInHero() {
  const { t } = useTranslation(['auth']);
  const keyboardVisible = useKeyboardVisible();

  return (
    <View className="flex-1 justify-end overflow-hidden px-7 pb-7.5 pt-4">
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className={cn('absolute inset-0', keyboardVisible && 'opacity-0')}>
        {HERO_ICONS.map(({ name, size, rotation, position }) => (
          <Icon3D
            key={name}
            name={name}
            size={size}
            style={{ position: 'absolute', ...position, transform: [{ rotate: `${rotation}deg` }] }}
          />
        ))}
      </View>
      <View className="gap-2.5">
        <AppIconTile transparent size={56} className="-m-1.75" />
        <Text className="mt-2 font-sans-extrabold text-6xl leading-9.25 tracking-tightest text-white">
          {t('auth:signIn.heroTitle')}
        </Text>
        <Text className="font-sans text-subhead leading-5.5 text-hero-muted">
          {t('auth:signIn.heroSubtitle')}
        </Text>
      </View>
    </View>
  );
}

export default function SignInScreen() {
  const { t } = useTranslation(['auth']);
  const social = useSocialSignIn();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <View
        pointerEvents="none"
        className="absolute inset-x-0 top-0 overflow-hidden bg-hero"
        style={{ height: height * HERO_BACKDROP_RATIO }}>
        <View className="absolute -right-22.5 -top-30 size-80 rounded-full bg-hero-glow" />
        <View className="absolute -left-35 top-37.5 size-70 rounded-full bg-hero-shade" />
      </View>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          bounces={false}
          contentContainerClassName="grow"
          contentContainerStyle={{ paddingTop: insets.top }}
          keyboardShouldPersistTaps="handled"
          overScrollMode="never"
          showsVerticalScrollIndicator={false}>
          <SignInHero />
          <View
            className="gap-3 rounded-t-4xl bg-background px-5 pt-6"
            style={{ paddingBottom: insets.bottom + 10 }}>
            <SocialButton
              disabled={social.pending === 'apple'}
              label={t('auth:signIn.continueWithGoogle')}
              pending={social.pending === 'google'}
              onPress={social.signInWithGoogle}
            />
            <AppleSignInButton
              disabled={social.pending !== null}
              onPress={social.signInWithApple}
            />
            <FormError message={social.error} />
            <Divider className="py-1.5" label={t('auth:signIn.or')} />
            <EmailSignInForm
              disabled={social.pending !== null}
              onSent={(email) => router.push({ pathname: '/verify-email', params: { email } })}
            />
            <View className="px-3 pt-1">
              <LegalFooter />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
