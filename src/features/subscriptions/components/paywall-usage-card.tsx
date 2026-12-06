import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { PaywallUsage } from '@/features/subscriptions/services/paywall-copy';
import { formatUsageLimit } from '@/features/subscriptions/services/subscription-summary';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { GlyphTile, type GlyphName } from '@/shared/components/ui/glyph';
import { cn } from '@/shared/lib/cn';

const tiles: { name: GlyphName; faded: boolean }[] = [
  { name: 'chave', faded: false },
  { name: 'fone-de-ouvido', faded: false },
  { name: 'cabide', faded: false },
  { name: 'caixa-aberta', faded: true },
];

export function PaywallUsageCard({ usage }: { usage: PaywallUsage }) {
  const { t } = useTranslation(['subscriptions', 'common']);
  const full = usage.used >= usage.limit;
  const percent = Math.round(Math.min(1, Math.max(0, usage.used / usage.limit)) * 100);

  return (
    <View className="rounded-panel bg-surface-usage px-4.5 pb-4.5 pt-4">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="font-sans-bold text-footnote text-muted-foreground">
          {t('subscriptions:usageCard.title')}
        </Text>
        <Text className="font-sans-extrabold text-subhead text-foreground">
          {usage.used} / {formatUsageLimit(usage.limit)}
        </Text>
      </View>

      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        className="mt-2.5 h-2.5 flex-row overflow-hidden rounded-full bg-tint-teal">
        {full ? (
          <>
            <View className="h-full flex-1 bg-primary" />
            <View className="h-full w-3.5 bg-destructive" />
          </>
        ) : (
          <View className="h-full bg-primary" style={{ width: `${percent}%` }} />
        )}
      </View>

      <View className="mt-3.5 flex-row items-center gap-2">
        {tiles.map((tile) => (
          <View
            className={cn(
              'h-11.5 w-11.5 items-center justify-center rounded-md bg-card',
              tile.faded && 'opacity-50',
            )}
            key={tile.name}>
            <GlyphTile name={tile.name} size={32} />
          </View>
        ))}
        <View className="h-11.5 flex-1 flex-row items-center justify-center gap-1.5 rounded-md border-2 border-dashed border-border-strong">
          <AppIcon
            colorClassName="accent-muted-foreground-2"
            name="add"
            size={12}
            strokeWidth={3}
          />
          <Text className="font-sans-bold text-xs text-muted-foreground-2" numberOfLines={1}>
            {t('subscriptions:usageCard.locked')}
          </Text>
        </View>
      </View>
    </View>
  );
}
