import { Text, View } from 'react-native';

import { PaywallBenefits } from '@/features/subscriptions/components/paywall-benefits';
import { PaywallHeadline } from '@/features/subscriptions/components/paywall-headline';
import {
  PAYWALL_BENEFITS,
  PAYWALL_PREMIUM_BADGE,
} from '@/features/subscriptions/services/paywall-copy';
import { Icon3D } from '@/shared/components/ui/icon-3d';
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
  return (
    <View className="gap-5">
      <PaywallHeadline
        badge={PAYWALL_PREMIUM_BADGE}
        subtitle={
          usedLabel
            ? `${usedLabel} e espaço de sobra. Itens, ambientes e fotos sem limite.`
            : 'Itens, ambientes e fotos sem limite, neste aparelho e em qualquer outro com a sua conta.'
        }
        title={'Seu cubbi é\nilimitado'}
      />
      <View className="flex-row items-center gap-3.5 rounded-[22px] border-2 border-primary bg-card p-4.5">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-sans-bold text-[14px] text-muted-foreground">{planLabel}</Text>
          <Text className="font-sans text-[13px] text-muted-foreground">
            {billingLine ?? 'Assinatura ativa'}
          </Text>
        </View>
        <Icon3D name="confirmacao" size={40} />
      </View>
      <PaywallBenefits benefits={PAYWALL_BENEFITS} />
      {canManage ? (
        <ListGroup>
          <ListRow icon="calendar" title={`Gerenciar na ${storeName}`} onPress={onManage} />
          <ListDivider />
          <ListRow
            chevron={false}
            icon="close"
            title="Cancelar assinatura"
            value={storeName}
            onPress={onManage}
          />
        </ListGroup>
      ) : null}
    </View>
  );
}
