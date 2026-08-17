import { useLocalSearchParams } from 'expo-router';

import { AuthScreen } from '@/features/auth/components/auth-screen';
import { SignUpForm } from '@/features/auth/forms/sign-up-form';

export default function SignUpScreen() {
  const { fromSignIn } = useLocalSearchParams<{ fromSignIn?: string }>();

  return (
    <AuthScreen showClose={fromSignIn === '1'} title="Criar conta">
      <SignUpForm />
    </AuthScreen>
  );
}
