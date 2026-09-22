import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, Text, View } from 'react-native';

import { PropertyList } from '@/features/properties/components/property-list';
import { AddPropertyRow, PropertyRow } from '@/features/properties/components/property-row';
import {
  useNodePropertiesQuery,
  useUpdatePropertyMutation,
} from '@/features/properties/hooks/use-node-properties';
import { toPropertyDraft } from '@/features/properties/hooks/use-property-target';
import type { NodeProperty } from '@/features/properties/types/property.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Stepper } from '@/shared/components/ui/stepper';
import { getApiErrorMessage } from '@/shared/services/api-error';

type NodePropertiesSectionProps = {
  nodeId: string;
};

export function NodePropertiesSection({ nodeId }: NodePropertiesSectionProps) {
  const { t } = useTranslation('properties');
  const properties = useNodePropertiesQuery(nodeId).data ?? [];
  const updateMutation = useUpdatePropertyMutation(nodeId);

  function add(): void {
    router.push({ pathname: '/properties', params: { nodeId } });
  }

  function edit(property: NodeProperty): void {
    router.push({ pathname: '/properties/edit', params: { nodeId, propertyId: property.id } });
  }

  function changeQuantity(property: NodeProperty, amount: number): void {
    if (property.value.type !== 'quantity') return;
    updateMutation.mutate(
      { propertyId: property.id, input: { value: { ...property.value, amount } } },
      {
        onError: (error) => Alert.alert(t('section.updateFailedTitle'), getApiErrorMessage(error)),
      },
    );
  }

  if (properties.length === 0) {
    return (
      <Pressable
        accessibilityRole="button"
        className="flex-row items-center gap-3.5 rounded-lg border-[1.5px] border-dashed border-border-strong px-4 py-3.5 active:bg-secondary"
        onPress={add}>
        <View className="h-10 w-10 items-center justify-center rounded-md bg-accent">
          <AppIcon colorClassName="accent-primary" name="sparkles" size={22} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-subhead text-foreground">
            {t('section.addMoreTitle')}
          </Text>
          <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">
            {t('section.addMoreHint')}
          </Text>
        </View>
        <Text className="font-sans-bold text-sm text-primary">{t('section.add')}</Text>
      </Pressable>
    );
  }

  return (
    <PropertyList
      footer={<AddPropertyRow label={t('section.addDetail')} onPress={add} />}
      properties={properties}
      renderRow={(property) => (
        <PropertyRow
          property={toPropertyDraft(property)}
          trailing={
            property.value.type === 'quantity' ? (
              <Stepper
                label={t('kinds.quantity')}
                value={property.value.amount}
                onChange={(amount) => changeQuantity(property, amount)}
              />
            ) : undefined
          }
          onPress={() => edit(property)}
        />
      )}
    />
  );
}
