import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Skeleton } from '@/shared/components/feedback/skeleton';

/** Espelha o hero + o bloco de informações de `InventoryEntryDetailsView`. */
export function InventoryEntryDetailsSkeleton() {
  const insets = useSafeAreaInsets();

  return (
    <View accessible accessibilityLabel="Carregando este item" className="gap-4">
      <View className="h-[340px] w-full bg-brand-soft">
        <View className="absolute left-6" style={{ top: insets.top + 12 }}>
          <Skeleton className="h-10 w-10 rounded-full" />
        </View>
      </View>

      <View className="gap-4.5 px-7 pt-3">
        <Skeleton className="h-3.5 w-2/5 rounded-full" />

        <View className="gap-2.5">
          <View className="flex-row items-center gap-2.5">
            <Skeleton className="h-7 w-20 rounded-icon" />
            <Skeleton className="h-3 w-36 rounded-full" />
          </View>
          <Skeleton className="h-8 w-3/4 rounded-full" />
        </View>

        <View className="gap-1.5">
          <Skeleton className="h-3.5 w-32 rounded-full" />
          <Skeleton className="h-4 w-full rounded-full" />
          <Skeleton className="h-4 w-4/5 rounded-full" />
        </View>

        <Skeleton className="h-[52px] rounded-input" />

        <View className="flex-row gap-3">
          <Skeleton className="h-14 flex-1 rounded-button" />
          <Skeleton className="h-14 flex-1 rounded-button" />
        </View>

        <Skeleton className="h-[50px] rounded-input" />
      </View>
    </View>
  );
}
