import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { Skeleton } from '@/shared/components/feedback/skeleton';
import { Screen } from '@/shared/components/ui/screen';

export function NodesHomeSkeleton() {
  return (
    <Screen className="bg-foreground" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <View
        accessible
        accessibilityLabel="Carregando sua página inicial"
        className="gap-6 bg-foreground px-6 pb-7 pt-3">
        <View className="flex-row items-center justify-between">
          <View className="gap-2">
            <Skeleton className="h-4 w-32 rounded-full bg-white/15" />
            <Skeleton className="h-8 w-52 rounded-full bg-white/15" />
            <Skeleton className="h-4 w-44 rounded-full bg-white/15" />
          </View>
          <Skeleton className="h-12 w-12 rounded-full bg-white/15" />
        </View>
        <Skeleton className="h-14 rounded-xl bg-white/15" />
      </View>
      <View className="flex-1 gap-8 bg-background px-6 pt-4">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </View>
    </Screen>
  );
}
