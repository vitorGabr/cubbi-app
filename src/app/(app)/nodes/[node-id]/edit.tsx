import { useLocalSearchParams } from 'expo-router';

import { EditNodeView } from '@/features/nodes/components/edit-node-view';

export default function EditNodeScreen() {
  const params = useLocalSearchParams<{ 'node-id': string }>();
  return <EditNodeView nodeId={params['node-id']} />;
}
