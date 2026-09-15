import { Stack } from 'expo-router';

import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { useStackScreenOptions } from '@/shared/hooks/use-stack-screen-options';

type ModalStackProps = {
  solidHeader?: boolean;
};

export function ModalStack({ solidHeader }: ModalStackProps) {
  const screenOptions = useStackScreenOptions({ solidHeader });

  return (
    <ModalScreenProviders>
      <Stack screenOptions={screenOptions} />
    </ModalScreenProviders>
  );
}
