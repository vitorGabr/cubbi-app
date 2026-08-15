import { AuthScreen } from '@/features/auth/components/auth-screen';
import { SignInForm } from '@/features/auth/forms/sign-in-form';

export default function SignInScreen() {
  return (
    <AuthScreen title="Entrar ou cadastrar">
      <SignInForm />
    </AuthScreen>
  );
}
