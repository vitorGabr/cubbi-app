import { AuthScreen } from '@/features/auth/components/auth-screen';
import { SignUpForm } from '@/features/auth/forms/sign-up-form';

export default function SignUpScreen() {
  return (
    <AuthScreen title="Criar conta">
      <SignUpForm />
    </AuthScreen>
  );
}
