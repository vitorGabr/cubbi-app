import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Skeleton } from '@/shared/components/feedback/skeleton';
import { hasNativeHeader } from '@/shared/lib/native-header';

export function NodeDetailsSkeleton() {
  const { t } = useTranslation(['nodes', 'common']);
  const insets = useSafeAreaInsets();

  return (
    <View
      accessible
      accessibilityLabel={t('nodes:items.loadingSkeleton')}
      className="bg-background">
      <View className="h-72 w-full bg-surface-secondary">
        {hasNativeHeader ? null : (
          <>
            <View className="absolute left-6" style={{ top: insets.top + 12 }}>
              <Skeleton className="h-10 w-10 rounded-full" />
            </View>
            <View className="absolute right-6 flex-row gap-2.5" style={{ top: insets.top + 12 }}>
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-10 w-10 rounded-full" />
            </View>
          </>
        )}
      </View>

      <View className="-mt-8 gap-5 rounded-t-4xl bg-background px-6 pb-10 pt-6">
        <Skeleton className="h-3.5 w-1/2 rounded-full" />

        <Skeleton className="h-9 w-3/4 rounded-full" />

        <View className="gap-2">
          <Skeleton className="h-5 w-full rounded-full" />
          <Skeleton className="h-5 w-5/6 rounded-full" />
        </View>

        <View className="flex-row gap-2.5">
          <Skeleton className="h-16 flex-1 rounded-xl" />
          <Skeleton className="h-16 flex-1 rounded-xl" />
        </View>

        <Skeleton className="h-24 rounded-xl" />
      </View>
    </View>
  );
}
