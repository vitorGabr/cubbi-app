import { useLocalSearchParams } from 'expo-router';

import { MoveInventoryEntryView } from '@/features/inventory-entries/components/move-inventory-entry-view';

export default function MoveInventoryEntryScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string; 'entry-id': string }>();
  return (
    <MoveInventoryEntryView
      inventoryId={params['inventory-id']}
      entryId={params['entry-id']}
    />
  );
}
