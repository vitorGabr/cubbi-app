import { useMutation } from '@tanstack/react-query';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { updateUser } from '@/features/auth/services/apis';

export function useUpdateUserMutation() {
  const { refreshSession } = useAuthSession();

  return useMutation({
    mutationFn: updateUser,
    // O nome também vive no cookie de sessão usado pela Início; a revalidação
    // evita que essa tela continue exibindo o valor anterior após salvar.
    onSuccess: refreshSession,
  });
}
