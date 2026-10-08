import { router, useLocalSearchParams } from 'expo-router';

import { LendComposer } from '@/features/loans/components/lend-composer';
import { formSheetEdges } from '@/shared/lib/native-header';

export default function LendNodeScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();

  return <LendComposer edges={formSheetEdges} nodeId={nodeId} onClose={() => router.back()} />;
}
