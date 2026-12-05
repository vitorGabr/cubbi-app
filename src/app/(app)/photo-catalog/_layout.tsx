import { Stack } from 'expo-router';

import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import {
  lightStatusBarOptions,
  useStackScreenOptions,
} from '@/shared/hooks/use-stack-screen-options';

export default function PhotoCatalogLayout() {
  const screenOptions = useStackScreenOptions({ solidHeader: true });

  return (
    <ModalScreenProviders>
      <Stack screenOptions={screenOptions}>
        <Stack.Screen
          name="camera"
          options={{
            presentation: 'fullScreenModal',
            headerShown: false,
            ...lightStatusBarOptions,
          }}
        />
      </Stack>
    </ModalScreenProviders>
  );
}
