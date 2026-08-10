import { useLocalSearchParams } from 'expo-router';

import { CreateNodeView } from '@/features/nodes/components/create-node-view';

export default function CreateNodeScreen() {
  const params = useLocalSearchParams<{ parentId: string }>();
  return <CreateNodeView parentId={params.parentId} />;
}
