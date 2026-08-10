import { useLocalSearchParams } from 'expo-router';

import { NodeDetailsView } from '@/features/nodes/components/node-details-view';

export default function NodeDetailsScreen() {
  const params = useLocalSearchParams<{ 'node-id': string }>();
  return <NodeDetailsView nodeId={params['node-id']} />;
}
