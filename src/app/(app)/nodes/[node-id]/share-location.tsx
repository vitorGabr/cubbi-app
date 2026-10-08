import { router, useLocalSearchParams } from 'expo-router';

import { LocationShareSheet } from '@/features/sharing/components/location-share-sheet';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

const sheetEdges = supportsNestedFormSheet
  ? (['left', 'right', 'bottom'] as const)
  : (['top', 'left', 'right', 'bottom'] as const);

export default function ShareLocationScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();

  return (
    <LocationShareSheet edges={[...sheetEdges]} nodeId={nodeId} onClose={() => router.back()} />
  );
}
