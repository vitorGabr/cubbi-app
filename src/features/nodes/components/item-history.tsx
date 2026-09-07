import { Text, View } from 'react-native';

import { buildHistoryEntries } from '@/features/nodes/services/item-history';
import type { NodeMove } from '@/features/nodes/types/node.types';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { cn } from '@/shared/lib/cn';

type ItemHistoryProps = {
  /** Mais recente primeiro, como vem da API. */
  history: NodeMove[];
  createdAt: string;
  /** Nome do ambiente atual, usado como origem quando o item nunca mudou de lugar. */
  currentParentTitle: string | null;
};

/** Linha do tempo "HISTÓRICO": cada mudança de lugar e, por último, o cadastro. */
export function ItemHistory({ history, createdAt, currentParentTitle }: ItemHistoryProps) {
  const entries = buildHistoryEntries(history, createdAt, currentParentTitle);

  return (
    <View className="gap-2.5">
      <SectionTitle title="Histórico" variant="overline" />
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
                <Text className="font-sans-bold text-[14px] text-foreground">{entry.title}</Text>
                <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                  {entry.date}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
