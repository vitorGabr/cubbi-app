import {
  type NativeStackNavigationOptions,
  router,
  Stack,
  useLocalSearchParams,
} from 'expo-router';

import { LocationShareSheet } from '@/features/sharing/components/location-share-sheet';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

const sheetOptions: NativeStackNavigationOptions = supportsNestedFormSheet
  ? {
      presentation: 'formSheet',
      headerShown: false,
      sheetAllowedDetents: [0.7],
      sheetCornerRadius: 28,
      sheetGrabberVisible: true,
    }
  : { presentation: 'modal', headerShown: false };

const sheetEdges = supportsNestedFormSheet
  ? (['left', 'right', 'bottom'] as const)
  : (['top', 'left', 'right', 'bottom'] as const);

export default function ShareLocationScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();

  return (
    <>
      <Stack.Screen options={sheetOptions} />
      <LocationShareSheet edges={[...sheetEdges]} nodeId={nodeId} onClose={() => router.back()} />
    </>
  );
}
