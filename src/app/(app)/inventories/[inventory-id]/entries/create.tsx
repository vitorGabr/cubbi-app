import { useLocalSearchParams } from 'expo-router';

import { CreateInventoryEntryView } from '@/features/inventory-entries/components/create-inventory-entry-view';

export default function CreateInventoryEntryScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string; parentId?: string }>();
  return (
    <CreateInventoryEntryView
      inventoryId={params['inventory-id']}
      parentId={params.parentId ?? null}
    />
  );
}
