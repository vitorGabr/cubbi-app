import { Text, View } from 'react-native';

import type { RevenueCatPackage } from '@/features/subscriptions/services/revenuecat';
import { formatPackagePrice } from '@/features/subscriptions/services/subscription-summary';
import { Button } from '@/shared/components/ui/button';

type SubscriptionPlanOptionsProps = {
  packages: RevenueCatPackage[];
  pendingPackage: string | null;
  onSelect: (packageIdentifier: string) => void;
};

export function SubscriptionPlanOptions({
  packages,
  pendingPackage,
  onSelect,
}: SubscriptionPlanOptionsProps) {
  return (
    <View className="gap-3">
      <Text className="font-sans-extrabold text-[17px] text-foreground">
        {packages.length === 1 ? 'Libere o app inteiro' : 'Escolha seu plano'}
      </Text>
      {packages.map((item) => (
        <View key={item.identifier} className="gap-4 rounded-2xl border border-border bg-white p-5">
          <View className="gap-1">
            <Text className="font-sans-bold text-[17px] text-foreground">{item.title}</Text>
            <Text className="font-sans-extrabold text-[30px] leading-9 text-foreground">
              {formatPackagePrice(item)}
            </Text>
            {/* A descrição vem do painel da loja: é o texto que o próprio produto anuncia. */}
            <Text className="font-sans text-sm leading-5 text-muted-foreground-2">
              {item.description}
            </Text>
          </View>
          <Button
            disabled={pendingPackage !== null}
            label="Assinar"
            pending={pendingPackage === item.identifier}
            size="md"
            onPress={() => onSelect(item.identifier)}
          />
        </View>
      ))}
    </View>
  );
}
