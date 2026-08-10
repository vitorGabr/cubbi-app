import { useLocalSearchParams } from 'expo-router';

import { NodeSearchView } from '@/features/nodes/components/node-search-view';

export default function NodeSearchScreen() {
  const params = useLocalSearchParams<{ 'inventory-id'?: string }>();
  return <NodeSearchView inventoryId={params['inventory-id'] ?? ''} />;
}
