import { View } from 'react-native';

import { InventoryEntryCardSkeleton } from '@/features/inventory-entries/components/inventory-entry-card-skeleton';
import { Skeleton } from '@/shared/components/feedback/skeleton';

const cardWidths = ['w-2/3', 'w-1/2', 'w-3/4', 'w-2/5', 'w-3/5'];

/** Espelha o cabeçalho + a lista de `ItemsHomeView` enquanto as queries carregam. */
export function ItemsHomeSkeleton() {
  return (
    <View accessible accessibilityLabel="Carregando seus itens" className="gap-4.5 px-6">
      <View className="flex-row items-center justify-between pt-1.5">
        <View className="gap-2">
          <Skeleton className="h-3.5 w-28 rounded-full" />
          <Skeleton className="h-7 w-44 rounded-full" />
        </View>
        <Skeleton className="h-11 w-11 rounded-full" />
      </View>

      <Skeleton className="h-[51px] rounded-input" />

      <View className="flex-row gap-2">
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="h-9 w-28 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </View>

      <View className="gap-3 pt-1.5">
        {cardWidths.map((width) => (
          <InventoryEntryCardSkeleton key={width} titleWidth={width} />
        ))}
      </View>
    </View>
  );
}
