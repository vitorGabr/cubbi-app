import { Redirect } from 'expo-router';

/**
 * Rota da aba "Adicionar". A aba nunca fica selecionada: o toque abre o cadastro em modal (ver os
 * layouts de `(tabs)`). Se alguém chegar aqui por link, volta para o início.
 */
export default function AddTabRoute() {
  return <Redirect href="/" />;
}
