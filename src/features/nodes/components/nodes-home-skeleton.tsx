import { View } from 'react-native';

import { Skeleton } from '@/shared/components/feedback/skeleton';
import { Screen } from '@/shared/components/ui/screen';

const ENVIRONMENT_PLACEHOLDERS = 3;
const RECENT_PLACEHOLDERS = 4;

export function NodesHomeSkeleton() {
  return (
    <Screen contentClassName="gap-8 px-4 pt-2" edges={['top', 'left', 'right']}>
      <View className="flex-row items-center justify-between">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="size-11 rounded-full" />
      </View>
      <View className="gap-2.5 px-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-64" />
      </View>
      <View className="gap-3.5 px-2">
        <Skeleton className="h-4 w-24" />
        <View className="flex-row gap-3 overflow-hidden">
          {Array.from({ length: ENVIRONMENT_PLACEHOLDERS }, (_, index) => (
            <Skeleton className="h-21 w-33 rounded-xl" key={index} />
          ))}
        </View>
      </View>
      <View className="gap-3 px-2">
        <Skeleton className="h-4 w-36" />
        {Array.from({ length: RECENT_PLACEHOLDERS }, (_, index) => (
          <View className="flex-row items-center gap-3.5" key={index}>
            <Skeleton className="size-12 rounded-md" />
            <View className="flex-1 gap-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}
