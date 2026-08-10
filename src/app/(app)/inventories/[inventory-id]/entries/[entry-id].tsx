import { useLocalSearchParams } from 'expo-router';

import { InventoryEntryDetailsView } from '@/features/inventory-entries/components/inventory-entry-details-view';

export default function InventoryEntryDetailsScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string; 'entry-id': string }>();
  return (
    <InventoryEntryDetailsView
      inventoryId={params['inventory-id']}
      entryId={params['entry-id']}
    />
  );
}
