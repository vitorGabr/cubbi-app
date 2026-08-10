import { useLocalSearchParams } from 'expo-router';

import { EditInventoryEntryView } from '@/features/inventory-entries/components/edit-inventory-entry-view';

export default function EditInventoryEntryScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string; 'entry-id': string }>();
  return (
    <EditInventoryEntryView
      inventoryId={params['inventory-id']}
      entryId={params['entry-id']}
    />
  );
}
