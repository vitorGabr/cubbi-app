import { View } from 'react-native';

import { Skeleton } from '@/shared/components/feedback/skeleton';
import { Screen } from '@/shared/components/ui/screen';

/** Esqueleto da Home v2: cabeçalho, busca, grade de ambientes e lista de itens. */
export function NodesHomeSkeleton() {
  return (
    <Screen edges={['top', 'left', 'right']}>
      <View className="gap-6">
        <View className="flex-row items-center justify-between py-2">
          <View className="flex-row items-center gap-2.5">
            <Skeleton className="h-10 w-10 rounded-xs" />
            <Skeleton className="h-8 w-32" />
          </View>
          <Skeleton className="h-8 w-8 rounded-full" />
        </View>
        <Skeleton className="h-[52px] rounded-lg" />
        <View className="gap-3.5">
          <Skeleton className="h-6 w-44" />
          <View className="flex-row gap-3">
            <Skeleton className="h-[124px] flex-1 rounded-xl" />
            <Skeleton className="h-[124px] flex-1 rounded-xl" />
          </View>
          <View className="flex-row gap-3">
            <Skeleton className="h-[124px] flex-1 rounded-xl" />
            <Skeleton className="h-[124px] flex-1 rounded-xl" />
          </View>
        </View>
        <View className="gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-[236px] rounded-xl" />
        </View>
      </View>
    </Screen>
  );
}
