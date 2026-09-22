import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { buildHistoryEntries } from '@/features/nodes/services/item-history';
import type { NodeMove } from '@/features/nodes/types/node.types';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { cn } from '@/shared/lib/cn';

type ItemHistoryProps = {
  history: NodeMove[];
  createdAt: string;

  currentParentTitle: string | null;
};

export function ItemHistory({ history, createdAt, currentParentTitle }: ItemHistoryProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const entries = buildHistoryEntries(history, createdAt, currentParentTitle);

  return (
    <View className="gap-2.5">
      <SectionTitle title={t('nodes:itemDetails.history')} variant="overline" />
      <View>
        {entries.map((entry, index) => {
          const isLast = index === entries.length - 1;
          return (
            <View className="flex-row gap-3" key={entry.key}>
              <View className="w-2.5 items-center pt-1.5">
                <View
                  className={cn(
                    'h-2.5 w-2.5 rounded-full',
                    index === 0 ? 'bg-primary' : 'bg-border-strong',
                  )}
                />
                {!isLast ? <View className="my-1 w-0.5 flex-1 bg-border" /> : null}
              </View>
              <View className={cn('min-w-0 flex-1', !isLast && 'pb-3.5')}>
                <Text className="font-sans-bold text-sm text-foreground">{entry.title}</Text>
                <Text className="mt-0.5 font-sans text-xs text-muted-foreground">{entry.date}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
