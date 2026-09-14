import { Stack } from 'expo-router';

import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { useStackScreenOptions } from '@/shared/hooks/use-stack-screen-options';

type ModalStackProps = {
  /** Ver `useStackScreenOptions`: use quando a tela tem áreas fixas fora do ScrollView. */
  solidHeader?: boolean;
};

/**
 * Layout para rotas abertas como `fullScreenModal`. O iOS apresenta esses modais fora do
 * UINavigationController do app, então é este Stack interno que dá ao modal um header nativo.
 */
export function ModalStack({ solidHeader }: ModalStackProps) {
  const screenOptions = useStackScreenOptions({ solidHeader });

  return (
    <ModalScreenProviders>
      <Stack screenOptions={screenOptions} />
    </ModalScreenProviders>
  );
}
