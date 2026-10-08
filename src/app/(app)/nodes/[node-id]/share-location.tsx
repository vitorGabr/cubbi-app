import { router, useLocalSearchParams } from 'expo-router';

import { LocationShareSheet } from '@/features/sharing/components/location-share-sheet';
import { formSheetEdges } from '@/shared/lib/native-header';

export default function ShareLocationScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();

  return (
    <LocationShareSheet edges={formSheetEdges} nodeId={nodeId} onClose={() => router.back()} />
  );
}
