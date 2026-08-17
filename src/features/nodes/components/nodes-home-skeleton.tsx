import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { Skeleton } from '@/shared/components/feedback/skeleton';
import { Screen } from '@/shared/components/ui/screen';

export function NodesHomeSkeleton() {
  return (
    <Screen contentClassName="px-5" edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <View accessible accessibilityLabel="Carregando sua página inicial" className="gap-5 pt-2">
        <View className="flex-row items-center gap-4">
          <View className="flex-1 gap-2">
            <Skeleton className="h-4 w-40 rounded-full" />
            <Skeleton className="h-9 w-44 rounded-full" />
          </View>
          <Skeleton className="h-11 w-11 rounded-full" />
        </View>

        <Skeleton className="h-12.5 rounded-xl bg-white" />

        <View className="flex-row gap-2">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </View>

        <View className="gap-3">
          <Skeleton className="h-3.5 w-44 rounded-full" />
          <Skeleton className="h-21.5 rounded-xl bg-white" />
          <Skeleton className="h-21.5 rounded-xl bg-white" />
          <Skeleton className="h-21.5 rounded-xl bg-white" />
        </View>
      </View>
    </Screen>
  );
}
