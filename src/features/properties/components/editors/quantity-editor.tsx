import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { BigNumberInput } from '@/features/properties/components/editors/big-number-input';
import type { ValueEditorProps } from '@/features/properties/components/editors/editor.types';
import { QUANTITY_UNITS, quantityUnitLabel } from '@/features/properties/services/property-catalog';
import { Chip } from '@/shared/components/ui/chip';
import { IconButton } from '@/shared/components/ui/icon-button';
import { SectionTitle } from '@/shared/components/ui/section-title';

export function QuantityEditor({ value, onChange }: ValueEditorProps<'quantity'>) {
  const { t } = useTranslation('properties');
  const units = QUANTITY_UNITS.includes(value.unit as (typeof QUANTITY_UNITS)[number])
    ? QUANTITY_UNITS
    : [value.unit, ...QUANTITY_UNITS];

  return (
    <View className="gap-5">
      <View className="gap-2">
        <View className="flex-row items-center justify-center gap-5">
          <IconButton
            accessibilityLabel={t('editors.quantity.decrease')}
            disabled={value.amount <= 0}
            icon="minus"
            size="lg"
            variant="primary"
            onPress={() => onChange({ ...value, amount: value.amount - 1 })}
          />
          <View className="min-w-28">
            <BigNumberInput
              accessibilityLabel={t('kinds.quantity')}
              fontSize={56}
              integer
              value={value.amount}
              onChange={(amount) => onChange({ ...value, amount: amount ?? 0 })}
            />
          </View>
          <IconButton
            accessibilityLabel={t('editors.quantity.increase')}
            icon="add"
            size="lg"
            variant="filled"
            onPress={() => onChange({ ...value, amount: value.amount + 1 })}
          />
        </View>
        <Text className="text-center font-sans text-footnote text-muted-foreground-2">
          {t('editors.quantity.hint')}
        </Text>
      </View>

      <View className="gap-2.5">
        <SectionTitle title={t('editors.unit')} variant="overline" />
        <ScrollView
          horizontal
          contentContainerClassName="gap-2"
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}>
          {units.map((unit) => (
            <Chip
              key={unit}
              label={quantityUnitLabel(unit)}
              selected={unit === value.unit}
              onPress={() => onChange({ ...value, unit })}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );
}
