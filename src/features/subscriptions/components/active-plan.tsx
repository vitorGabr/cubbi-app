import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { PaywallBenefits } from '@/features/subscriptions/components/paywall-benefits';
import { PaywallHeadline } from '@/features/subscriptions/components/paywall-headline';
import { getPaywallBenefits } from '@/features/subscriptions/services/paywall-copy';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { ListDivider, ListGroup, ListRow } from '@/shared/components/ui/list-row';

type ActivePlanProps = {
  billingLine: string | null;
  usedLabel: string | null;
  planLabel: string;
  storeName: string;
  canManage: boolean;
  onManage: () => void;
};

export function ActivePlan({
  billingLine,
  usedLabel,
  planLabel,
  storeName,
  canManage,
  onManage,
}: ActivePlanProps) {
  const { t } = useTranslation(['subscriptions', 'common']);

  return (
    <View className="gap-5">
      <PaywallHeadline
        badge={t('subscriptions:copy.badges.premium')}
        subtitle={
          usedLabel
            ? t('subscriptions:activePlan.subtitleWithUsage', { usedLabel })
            : t('subscriptions:activePlan.subtitle')
        }
        title={t('subscriptions:activePlan.title')}
      />
      <View className="flex-row items-center gap-3.5 rounded-panel border-2 border-primary bg-card p-4.5">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-sans-bold text-sm text-muted-foreground">{planLabel}</Text>
          <Text className="font-sans text-footnote text-muted-foreground">
            {billingLine ?? t('subscriptions:activePlan.activeLine')}
          </Text>
        </View>
        <GlyphTile name="confirmacao" size={40} />
      </View>
      <PaywallBenefits benefits={getPaywallBenefits()} />
      {canManage ? (
        <ListGroup>
          <ListRow
            icon="calendar"
            title={t('subscriptions:activePlan.manage', { storeName })}
            onPress={onManage}
          />
          <ListDivider />
          <ListRow
            chevron={false}
            icon="close"
            title={t('subscriptions:activePlan.cancel')}
            value={storeName}
            onPress={onManage}
          />
        </ListGroup>
      ) : null}
    </View>
  );
}
