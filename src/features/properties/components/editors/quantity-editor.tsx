import { ScrollView, Text, View } from 'react-native';

import { BigNumberInput } from '@/features/properties/components/editors/big-number-input';
import type { ValueEditorProps } from '@/features/properties/components/editors/editor.types';
import { QUANTITY_UNITS } from '@/features/properties/services/property-catalog';
import { Chip } from '@/shared/components/ui/chip';
import { IconButton } from '@/shared/components/ui/icon-button';
import { SectionTitle } from '@/shared/components/ui/section-title';

export function QuantityEditor({ value, onChange }: ValueEditorProps<'quantity'>) {
  const units = QUANTITY_UNITS.includes(value.unit as (typeof QUANTITY_UNITS)[number])
    ? QUANTITY_UNITS
    : [value.unit, ...QUANTITY_UNITS];

  return (
    <View className="gap-5">
      <View className="gap-2">
        <View className="flex-row items-center justify-center gap-5">
          <IconButton
            accessibilityLabel="Diminuir quantidade"
            disabled={value.amount <= 0}
            icon="minus"
            size="lg"
            variant="primary"
            onPress={() => onChange({ ...value, amount: value.amount - 1 })}
          />
          <View className="min-w-28">
            <BigNumberInput
              accessibilityLabel="Quantidade"
              fontSize={56}
              integer
              value={value.amount}
              onChange={(amount) => onChange({ ...value, amount: amount ?? 0 })}
            />
          </View>
          <IconButton
            accessibilityLabel="Aumentar quantidade"
            icon="add"
            size="lg"
            variant="filled"
            onPress={() => onChange({ ...value, amount: value.amount + 1 })}
          />
        </View>
        <Text className="text-center font-sans text-footnote text-muted-foreground-2">
          Toque no número para digitar
        </Text>
      </View>

      <View className="gap-2.5">
        <SectionTitle title="Unidade" variant="overline" />
        <ScrollView
          horizontal
          contentContainerClassName="gap-2"
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}>
          {units.map((unit) => (
            <Chip
              key={unit}
              label={unit}
              selected={unit === value.unit}
              onPress={() => onChange({ ...value, unit })}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );
}
