import { View } from 'react-native';

import { Skeleton } from '@/shared/components/feedback/skeleton';

/** Espelha a geometria de `InventoryEntryCard` (miniatura + 3 linhas + chevron). */
export function InventoryEntryCardSkeleton({ titleWidth = 'w-2/3' }: { titleWidth?: string }) {
  return (
    <View className="flex-row items-center gap-3.5 rounded-card border border-line-soft bg-white p-3">
      <Skeleton className="h-15 w-15 rounded-icon" />
      <View className="min-w-0 flex-1 gap-2">
        <Skeleton className={`h-4 rounded-full ${titleWidth}`} />
        <Skeleton className="h-3.5 w-11/12 rounded-full" />
        <Skeleton className="h-3 w-20 rounded-full" />
      </View>
      <Skeleton className="h-4 w-4 rounded-full" />
    </View>
  );
}
