import { useLocalSearchParams } from 'expo-router';

import { InventorySearchView } from '@/features/inventory-entries/components/inventory-search-view';

export default function InventorySearchScreen() {
  const params = useLocalSearchParams<{ 'inventory-id'?: string }>();
  return <InventorySearchView inventoryId={params['inventory-id'] ?? ''} />;
}
