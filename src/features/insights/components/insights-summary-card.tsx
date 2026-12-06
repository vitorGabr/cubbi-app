import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useInsightsQuery } from '@/features/insights/hooks/use-insights-query';
import { attentionCount, hasInsights } from '@/features/insights/services/insights-sections';
import { formatMoney } from '@/features/properties/services/property-rules';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';

export function InsightsSummaryCard() {
  const { t } = useTranslation(['insights', 'common']);
  const insightsQuery = useInsightsQuery();
  const insights = insightsQuery.data;

  if (!insights || !hasInsights(insights)) {
    return null;
  }

  const attention = attentionCount(insights);
  const lines = [
    insights.value.pricedItems > 0
      ? t('insights:summary.value', { value: formatMoney(insights.value.totalCents) })
      : null,
    attention > 0 ? t('insights:summary.attention', { count: attention }) : null,
  ].filter((line): line is string => line !== null);

  return (
    <Card
      accessibilityLabel={[t('insights:summary.title'), ...lines].join('. ')}
      className="flex-row items-center gap-3.5 px-4 py-3.5"
      variant="accent"
      onPress={() => router.push('/insights')}>
      <GlyphTile name="resumo-da-casa" size={48} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-xs uppercase tracking-wide text-primary">
          {t('insights:summary.title')}
        </Text>
        {lines.map((line) => (
          <Text
            className="mt-0.5 font-sans-bold text-subhead text-foreground"
            key={line}
            numberOfLines={1}>
            {line}
          </Text>
        ))}
      </View>
      <AppIcon colorClassName="accent-brand" name="chevron-right" size={16} />
    </Card>
  );
}
