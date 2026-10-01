import { useTranslation } from 'react-i18next';
import { Text, TextInput, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { BigNumberInput } from '@/features/properties/components/editors/big-number-input';
import type { ValueEditorProps } from '@/features/properties/components/editors/editor.types';
import {
  CONDITIONS,
  conditionHint,
  conditionLabel,
  WEIGHT_UNITS,
} from '@/features/properties/services/property-catalog';
import { Chip } from '@/shared/components/ui/chip';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';
import { fonts } from '@/shared/design/theme';

const WEIGHT_UNIT_OPTIONS = WEIGHT_UNITS.map((unit) => ({ value: unit, label: unit }));

export function WeightEditor({ value, onChange }: ValueEditorProps<'weight'>) {
  const { t } = useTranslation('properties');

  return (
    <View className="gap-5">
      <BigNumberInput
        accessibilityLabel={t('kinds.weight')}
        autoFocus
        fontSize={56}
        suffix={value.unit}
        value={value.amount}
        onChange={(amount) => onChange({ ...value, amount: amount ?? 0 })}
      />
      <View className="gap-2.5">
        <SectionTitle title={t('editors.unit')} variant="overline" />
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
  const { t } = useTranslation('properties');

  return (
    <View className="gap-3.5">
      <BigNumberInput
        accessibilityLabel={t('editors.money.label')}
        autoFocus
        prefix="R$"
        value={value.amountCents / 100}
        onChange={(amount) =>
          onChange({ type: 'money', amountCents: Math.round((amount ?? 0) * 100) })
        }
      />
      <Text className="px-5 text-center font-sans text-footnote text-muted-foreground-2">
        {t('editors.money.hint')}
      </Text>
    </View>
  );
}

export function NumberEditor({ value, onChange }: ValueEditorProps<'number'>) {
  const { t } = useTranslation('properties');

  return (
    <BigNumberInput
      accessibilityLabel={t('editors.number')}
      autoFocus
      value={value.number}
      onChange={(number) => onChange({ type: 'number', number: number ?? 0 })}
    />
  );
}

type TextEditorProps = ValueEditorProps<'text'> & { placeholder: string };

export function TextEditor({ value, onChange, placeholder }: TextEditorProps) {
  const [mutedForeground3Color, primaryColor, foregroundColor] = useCSSVariable([
    '--color-muted-foreground-3',
    '--color-primary',
    '--color-foreground',
  ]) as string[];

  return (
    <TextInput
      accessibilityLabel={placeholder}
      autoCapitalize="words"
      autoFocus
      maxLength={120}
      placeholder={placeholder}
      placeholderTextColor={mutedForeground3Color}
      selectionColor={primaryColor}
      style={{
        color: foregroundColor,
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
  const hint = conditionHint(value.condition);

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        {CONDITIONS.map((condition) => (
          <Chip
            key={condition}
            label={conditionLabel(condition)}
            selected={condition === value.condition}
            onPress={() => onChange({ type: 'condition', condition })}
          />
        ))}
      </View>
      <Text className="font-sans text-footnote text-muted-foreground">{hint}</Text>
    </View>
  );
}

export function BooleanEditor({ value, onChange }: ValueEditorProps<'boolean'>) {
  const { t } = useTranslation('properties');
  const options = [
    { value: 'yes', label: t('values.yes') },
    { value: 'no', label: t('values.no') },
  ] as const;

  return (
    <SegmentedControl
      options={options}
      value={value.checked ? 'yes' : 'no'}
      onChange={(choice) => onChange({ type: 'boolean', checked: choice === 'yes' })}
    />
  );
}
