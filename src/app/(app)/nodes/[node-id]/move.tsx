import { useLocalSearchParams } from 'expo-router';

import { MoveNodeView } from '@/features/nodes/components/move-node-view';

export default function MoveNodeScreen() {
  const params = useLocalSearchParams<{ 'node-id': string }>();
  return <MoveNodeView nodeId={params['node-id']} />;
}
