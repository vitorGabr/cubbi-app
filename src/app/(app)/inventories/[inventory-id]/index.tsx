import { useLocalSearchParams } from 'expo-router';

import { InventoryDetailsView } from '@/features/inventory-entries/components/inventory-details-view';

export default function InventoryDetailsScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string }>();
  return <InventoryDetailsView inventoryId={params['inventory-id']} />;
}
