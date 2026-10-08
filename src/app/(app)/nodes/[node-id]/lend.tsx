import { router, useLocalSearchParams } from 'expo-router';

import { LendComposer } from '@/features/loans/components/lend-composer';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

const sheetEdges = supportsNestedFormSheet
  ? (['left', 'right', 'bottom'] as const)
  : (['top', 'left', 'right', 'bottom'] as const);

export default function LendNodeScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();

  return <LendComposer edges={[...sheetEdges]} nodeId={nodeId} onClose={() => router.back()} />;
}
