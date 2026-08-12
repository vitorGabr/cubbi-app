import { AuthRequestError, authErrorMessage } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

/**
 * Devolve `true` só quando o fluxo terminou com sessão ativa.
 *
 * O plugin expo abre o navegador e resolve sem erro tanto no cancelamento
 * quanto na falha do callback (ex.: `account_not_linked`): ele apenas procura o
 * cookie na URL de retorno e desiste em silêncio se não achar. Conferir a
 * sessão depois é a única forma de saber se o login funcionou.
 */
export async function signInWithGoogle(): Promise<boolean> {
  const result = await authClient.signIn.social({
    provider: 'google',
    callbackURL: '/',
    errorCallbackURL: '/sign-in',
  });

  if (result.error) {
    throw new AuthRequestError(authErrorMessage(result.error.message));
  }

  const { data } = await authClient.getSession();
  return Boolean(data);
}
