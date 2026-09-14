import { Text, View } from 'react-native';

import { PREMIUM_IMAGES_PER_NODE } from '@/features/subscriptions/services/plan-access';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { ListDivider, ListGroup, ListRow } from '@/shared/components/ui/list-row';

type ActivePlanProps = {
  billingLine: string | null;
  usedLabel: string | null;
  storeName: string;
  canManage: boolean;
  onManage: () => void;
};

export function ActivePlan({
  billingLine,
  usedLabel,
  storeName,
  canManage,
  onManage,
}: ActivePlanProps) {
  return (
    <View className="gap-5">
      <View className="items-center gap-2 px-1">
        <Text className="text-center font-sans-extrabold text-[26px] leading-7.5 tracking-[-0.8px] text-foreground">
          Você é Premium
        </Text>
        <Text className="text-center font-sans text-[15px] leading-5.5 text-muted-foreground">
          {[usedLabel, billingLine].filter(Boolean).join(' · ') || 'Itens e ambientes ilimitados.'}
        </Text>
      </View>
      <Card className="flex-row items-center gap-3 px-4 py-3.5" variant="accent">
        <Icon3D name="confirmacao" size={40} />
        <Text className="min-w-0 flex-1 font-sans-semibold text-[15px] leading-5 text-foreground">
          Itens e ambientes ilimitados e até {PREMIUM_IMAGES_PER_NODE} fotos por item, neste
          aparelho e em qualquer outro com a sua conta.
        </Text>
      </Card>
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
