import { ScrollView, View } from 'react-native';

import { HomeHeader } from '@/features/nodes/components/home-header';
import { Skeleton } from '@/shared/components/feedback/skeleton';
import { Screen } from '@/shared/components/ui/screen';
import { hasNativeHeader } from '@/shared/lib/native-header';

export function NodesHomeSkeleton() {
  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerClassName="gap-6 px-5"
        contentInsetAdjustmentBehavior="automatic"
        scrollEnabled={false}>
        {hasNativeHeader ? (
          <HomeHeader />
        ) : (
          <View className="flex-row items-center justify-between py-2">
            <View className="flex-row items-center gap-2.5">
              <Skeleton className="h-10 w-10 rounded-xs" />
              <Skeleton className="h-8 w-32" />
            </View>
            <Skeleton className="h-8 w-8 rounded-full" />
          </View>
        )}
        <Skeleton className="h-13 rounded-lg" />
        <View className="gap-3.5">
          <Skeleton className="h-6 w-44" />
          <View className="flex-row gap-3">
            <Skeleton className="h-31 flex-1 rounded-xl" />
            <Skeleton className="h-31 flex-1 rounded-xl" />
          </View>
          <View className="flex-row gap-3">
            <Skeleton className="h-31 flex-1 rounded-xl" />
            <Skeleton className="h-31 flex-1 rounded-xl" />
          </View>
        </View>
        <View className="gap-3">
          <Skeleton className="h-6 w-28" />
          <View className="flex-row gap-3 overflow-hidden">
            <Skeleton className="h-32 w-50 rounded-xl" />
            <Skeleton className="h-32 w-50 rounded-xl" />
          </View>
        </View>
        <View className="gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-59 rounded-xl" />
        </View>
      </ScrollView>
    </Screen>
  );
}
