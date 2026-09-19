import { Text, TextInput, View } from 'react-native';

import { BigNumberInput } from '@/features/properties/components/editors/big-number-input';
import type { ValueEditorProps } from '@/features/properties/components/editors/editor.types';
import { CONDITIONS, WEIGHT_UNITS } from '@/features/properties/services/property-catalog';
import { Chip } from '@/shared/components/ui/chip';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';
import { fonts } from '@/shared/design/theme';
import { useColors } from '@/shared/hooks/use-colors';

const WEIGHT_UNIT_OPTIONS = WEIGHT_UNITS.map((unit) => ({ value: unit, label: unit }));
const BOOLEAN_OPTIONS = [
  { value: 'yes', label: 'Sim' },
  { value: 'no', label: 'Não' },
] as const;

export function WeightEditor({ value, onChange }: ValueEditorProps<'weight'>) {
  return (
    <View className="gap-5">
      <BigNumberInput
        accessibilityLabel="Peso"
        autoFocus
        fontSize={56}
        suffix={value.unit}
        value={value.amount}
        onChange={(amount) => onChange({ ...value, amount: amount ?? 0 })}
      />
      <View className="gap-2.5">
        <SectionTitle title="Unidade" variant="overline" />
        <SegmentedControl
          options={WEIGHT_UNIT_OPTIONS}
          value={value.unit}
          onChange={(unit) => onChange({ ...value, unit })}
        />
      </View>
    </View>
  );
}

export function MoneyEditor({ value, onChange }: ValueEditorProps<'money'>) {
  return (
    <View className="gap-3.5">
      <BigNumberInput
        accessibilityLabel="Valor em reais"
        autoFocus
        prefix="R$"
        value={value.amountCents / 100}
        onChange={(amount) =>
          onChange({ type: 'money', amountCents: Math.round((amount ?? 0) * 100) })
        }
      />
      <Text className="px-5 text-center font-sans text-footnote text-muted-foreground-2">
        Usamos o valor para somar o que você tem em cada ambiente.
      </Text>
    </View>
  );
}

export function NumberEditor({ value, onChange }: ValueEditorProps<'number'>) {
  return (
    <BigNumberInput
      accessibilityLabel="Número"
      autoFocus
      value={value.number}
      onChange={(number) => onChange({ type: 'number', number: number ?? 0 })}
    />
  );
}

type TextEditorProps = ValueEditorProps<'text'> & { placeholder: string };

export function TextEditor({ value, onChange, placeholder }: TextEditorProps) {
  const colors = useColors();

  return (
    <TextInput
      accessibilityLabel={placeholder}
      autoCapitalize="words"
      autoFocus
      maxLength={120}
      placeholder={placeholder}
      placeholderTextColor={colors.mutedForeground3}
      selectionColor={colors.primary}
      style={{
        color: colors.foreground,
        fontFamily: fonts.extrabold,
        fontSize: 30,
        letterSpacing: -0.8,
        padding: 0,
        textAlign: 'center',
      }}
      value={value.text}
      onChangeText={(text) => onChange({ type: 'text', text })}
    />
  );
}

export function ConditionEditor({ value, onChange }: ValueEditorProps<'condition'>) {
  const hint = CONDITIONS.find((option) => option.condition === value.condition)?.hint;

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        {CONDITIONS.map((option) => (
          <Chip
            key={option.condition}
            label={option.label}
            selected={option.condition === value.condition}
            onPress={() => onChange({ type: 'condition', condition: option.condition })}
          />
        ))}
      </View>
      <Text className="font-sans text-footnote text-muted-foreground">{hint}</Text>
    </View>
  );
}

export function BooleanEditor({ value, onChange }: ValueEditorProps<'boolean'>) {
  return (
    <SegmentedControl
      options={BOOLEAN_OPTIONS}
      value={value.checked ? 'yes' : 'no'}
      onChange={(choice) => onChange({ type: 'boolean', checked: choice === 'yes' })}
    />
  );
}
