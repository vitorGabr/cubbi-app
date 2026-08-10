import { AuthScreen } from '@/features/auth/components/auth-screen';
import { SignInForm } from '@/features/auth/forms/sign-in-form';

export function SignInView() {
  return (
    <AuthScreen title="Entrar ou cadastrar">
      <SignInForm />
    </AuthScreen>
  );
}
