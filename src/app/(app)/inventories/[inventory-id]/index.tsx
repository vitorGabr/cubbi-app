import { useLocalSearchParams } from 'expo-router';

import { InventoryDetailsView } from '@/features/inventories/components/inventory-details-view';

export default function InventoryDetailsScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string }>();
  return <InventoryDetailsView inventoryId={params['inventory-id']} />;
}
