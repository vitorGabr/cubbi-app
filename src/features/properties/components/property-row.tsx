import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { propertyKindSpec } from '@/features/properties/services/property-catalog';
import { formatPropertyValue, propertyLabel } from '@/features/properties/services/property-rules';
import type { PropertyDraft } from '@/features/properties/types/property.types';
import { AppIcon } from '@/shared/components/ui/app-icon';

type PropertyRowProps = {
  property: PropertyDraft;
  trailing?: ReactNode;
  onPress: () => void;
};

export function PropertyRow({ property, trailing, onPress }: PropertyRowProps) {
  const { t } = useTranslation('properties');
  const label = propertyLabel(property);
  const value = formatPropertyValue(property.kind, property.value);

  return (
    <View className="min-h-11 flex-row items-center gap-3 py-2">
      <Pressable
        accessibilityHint={t('row.editHint')}
        accessibilityLabel={`${label}: ${value}`}
        accessibilityRole="button"
        className="min-w-0 flex-1 flex-row items-center gap-3 active:opacity-70"
        onPress={onPress}>
        <View className="h-8 w-8 items-center justify-center rounded-sm bg-secondary">
          <AppIcon
            colorClassName="accent-primary"
            name={propertyKindSpec(property.kind).icon}
            size={18}
          />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-sans-semibold text-xs text-muted-foreground" numberOfLines={1}>
            {label}
          </Text>
          <Text className="mt-px font-sans-semibold text-base text-foreground" numberOfLines={1}>
            {value}
          </Text>
        </View>
      </Pressable>
      {trailing}
    </View>
  );
}

type AddPropertyRowProps = {
  label: string;
  onPress: () => void;
};

export function AddPropertyRow({ label, onPress }: AddPropertyRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-11 flex-row items-center gap-3 py-2 active:opacity-70"
      onPress={onPress}>
      <View className="h-8 w-8 items-center justify-center rounded-sm border-[1.5px] border-dashed border-border-strong">
        <AppIcon colorClassName="accent-primary" name="add" size={16} />
      </View>
      <Text className="font-sans-bold text-subhead text-primary">{label}</Text>
    </Pressable>
  );
}
