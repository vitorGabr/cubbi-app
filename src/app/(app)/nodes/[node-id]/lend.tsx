import {
  type NativeStackNavigationOptions,
  router,
  Stack,
  useLocalSearchParams,
} from 'expo-router';

import { LendComposer } from '@/features/loans/components/lend-composer';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

const sheetOptions: NativeStackNavigationOptions = supportsNestedFormSheet
  ? {
      presentation: 'formSheet',
      headerShown: false,
      sheetAllowedDetents: [0.92],
      sheetCornerRadius: 28,
      sheetGrabberVisible: true,
    }
  : { presentation: 'modal', headerShown: false };

const sheetEdges = supportsNestedFormSheet
  ? (['left', 'right', 'bottom'] as const)
  : (['top', 'left', 'right', 'bottom'] as const);

export default function LendNodeScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();

  return (
    <>
      <Stack.Screen options={sheetOptions} />
      <LendComposer edges={[...sheetEdges]} nodeId={nodeId} onClose={() => router.back()} />
    </>
  );
}
