import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import {
  deadlineLabel,
  groupDeadlines,
  valueShare,
} from '@/features/insights/services/insights-sections';
import type {
  Deadline,
  EnvironmentValue,
  InventoryInsights,
} from '@/features/insights/types/insights.types';
import { ItemRow } from '@/features/nodes/components/item-row';
import { environmentIconOf } from '@/features/nodes/services/environment';
import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { formatMoney } from '@/features/properties/services/property-rules';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { ListDivider } from '@/shared/components/ui/list-row';
import { ProgressBar } from '@/shared/components/ui/progress-bar';
import { SectionTitle } from '@/shared/components/ui/section-title';

const emptyIndex = buildNodeIndex();

export function ValueSection({ value }: Pick<InventoryInsights, 'value'>) {
  const { t } = useTranslation(['insights', 'common']);

  if (value.pricedItems === 0) {
    return null;
  }

  return (
    <View className="gap-3">
      <SectionTitle title={t('insights:value.title')} />
      <Card className="gap-4 px-4 py-4">
        <View>
          <Text className="font-sans-extrabold text-4xl tracking-tighter text-foreground">
            {formatMoney(value.totalCents)}
          </Text>
          <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">
            {t('insights:value.subtitle', { count: value.pricedItems })}
          </Text>
        </View>
        <View className="gap-1">
          {value.environments.map((entry) => (
            <EnvironmentValueRow
              entry={entry}
              key={entry.environment.id}
              total={value.totalCents}
            />
          ))}
        </View>
      </Card>
    </View>
  );
}

function EnvironmentValueRow({ entry, total }: { entry: EnvironmentValue; total: number }) {
  const { t } = useTranslation(['insights', 'common']);
  const { environment } = entry;

  return (
    <Pressable
      accessibilityLabel={t('insights:value.environmentLabel', {
        title: environment.title,
        value: formatMoney(entry.totalCents),
      })}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-lg py-2 active:bg-secondary"
      onPress={() => router.push(`/environments/${environment.id}`)}>
      <GlyphTile name={environmentIconOf(environment)} size={40} />
      <View className="min-w-0 flex-1 gap-1.5">
        <View className="flex-row items-baseline justify-between gap-2">
          <Text
            className="min-w-0 flex-1 font-sans-bold text-subhead text-foreground"
            numberOfLines={1}>
            {environment.title}
          </Text>
          <Text className="font-sans-bold text-subhead text-foreground">
            {formatMoney(entry.totalCents)}
          </Text>
        </View>
        <ProgressBar value={valueShare(entry, total)} />
      </View>
    </Pressable>
  );
}

export function DeadlinesSection({
  deadlines,
  today,
}: Pick<InventoryInsights, 'deadlines' | 'today'>) {
  const { t } = useTranslation(['insights', 'common']);
  const { overdue, upcoming } = groupDeadlines(deadlines, today);

  if (deadlines.length === 0) {
    return null;
  }

  return (
    <View className="gap-3">
      <SectionTitle title={t('insights:deadlines.title')} />
      {overdue.length > 0 ? (
        <DeadlineGroup deadlines={overdue} title={t('insights:deadlines.overdue')} today={today} />
      ) : null}
      {upcoming.length > 0 ? (
        <DeadlineGroup
          deadlines={upcoming}
          title={t('insights:deadlines.upcoming')}
          today={today}
        />
      ) : null}
    </View>
  );
}

function DeadlineGroup({
  deadlines,
  title,
  today,
}: {
  deadlines: Deadline[];
  title: string;
  today: string;
}) {
  return (
    <View className="gap-2">
      <SectionTitle title={title} variant="overline" />
      <Card>
        {deadlines.map((deadline, index) => (
          <View key={`${deadline.node.id}:${deadline.kind}`}>
            {index > 0 ? <ListDivider /> : null}
            <ItemRow
              href={`/nodes/${deadline.node.id}`}
              node={deadline.node}
              showDate={false}
              subtitle={[deadlineLabel(deadline, today), locationOf(deadline.node)]
                .filter(Boolean)
                .join(' · ')}
            />
          </View>
        ))}
      </Card>
    </View>
  );
}

export function NodeListSection({ nodes, title }: { nodes: NodeListItem[]; title: string }) {
  if (nodes.length === 0) {
    return null;
  }

  return (
    <View className="gap-3">
      <SectionTitle title={title} />
      <Card>
        {nodes.map((node, index) => (
          <View key={node.id}>
            {index > 0 ? <ListDivider /> : null}
            <ItemRow
              href={`/nodes/${node.id}`}
              node={node}
              showDate={false}
              subtitle={locationOf(node)}
            />
          </View>
        ))}
      </Card>
    </View>
  );
}

function locationOf(node: NodeListItem): string {
  return nodeLocationLabel(node, emptyIndex);
}
