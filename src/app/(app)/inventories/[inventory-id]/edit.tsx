import { useLocalSearchParams } from 'expo-router';

import { EditInventoryView } from '@/features/inventories/components/edit-inventory-view';

export default function EditInventoryScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string }>();
  return <EditInventoryView inventoryId={params['inventory-id']} />;
}
