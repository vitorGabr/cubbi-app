import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors, shadows } from '@/shared/design/theme';

type SubscriptionBilling = {
  /** "Cobrado pela App Store" */
  title: string;
  /** Conta do app; a loja não expõe o e-mail usado na compra. */
  subtitle: string | null;
  isApple: boolean;
  onManage: () => void;
};

type SubscriptionPlanCardProps = {
  planName: string;
  /** "Renova em 21 de agosto · R$ 29,90/mês" */
  billingLine: string | null;
  /** Frase de apoio quando não há assinatura, no lugar da linha de cobrança. */
  description: string | null;
  billing: SubscriptionBilling | null;
};

export function SubscriptionPlanCard({
  planName,
  billingLine,
  description,
  billing,
}: SubscriptionPlanCardProps) {
  const supportingLine = billingLine ?? description;

  return (
    <View className="gap-4 rounded-2xl bg-white p-5" style={{ boxShadow: shadows.card }}>
      <View className="gap-1">
        <Text className="font-sans-bold text-xs tracking-[1.2px] text-muted-foreground-3">
          PLANO ATUAL
        </Text>
        <Text className="font-sans-extrabold text-[34px] leading-[42px] text-foreground">
          {planName}
        </Text>
      </View>

      {supportingLine ? (
        <Text className="font-sans text-[15px] leading-6 text-muted-foreground-3">
          {supportingLine}
        </Text>
      ) : null}

      {billing ? (
        <View className="flex-row items-center gap-3.5 border-t border-border-soft pt-4">
          <View className="h-12 w-12 items-center justify-center rounded-md bg-muted">
            <AppIcon
              color={colors.foreground}
              name={billing.isApple ? 'apple' : 'store'}
              size={22}
            />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-sans-bold text-[15px] text-foreground" numberOfLines={1}>
              {billing.title}
            </Text>
            {billing.subtitle ? (
              <Text className="mt-0.5 font-sans text-sm text-muted-foreground-3" numberOfLines={1}>
                {billing.subtitle}
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            className="active:opacity-70"
            hitSlop={8}
            onPress={billing.onManage}>
            <Text className="font-sans-bold text-[15px] text-accent-foreground">Gerenciar</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
