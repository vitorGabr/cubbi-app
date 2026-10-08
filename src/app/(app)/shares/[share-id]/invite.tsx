import { router, useLocalSearchParams } from 'expo-router';

import { InviteComposer } from '@/features/sharing/components/invite-composer';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

const sheetEdges = supportsNestedFormSheet
  ? (['left', 'right', 'bottom'] as const)
  : (['top', 'left', 'right', 'bottom'] as const);

export default function InviteShareScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();

  return <InviteComposer edges={[...sheetEdges]} shareId={shareId} onClose={() => router.back()} />;
}
