import { AuthScreen } from '@/features/auth/components/auth-screen';
import { SignUpForm } from '@/features/auth/forms/sign-up-form';

export function SignUpView() {
  return (
    <AuthScreen title="Criar conta">
      <SignUpForm />
    </AuthScreen>
  );
}
