import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import {
  decimalSeparator,
  formatNumber,
  parseDecimal,
} from '@/features/properties/services/property-rules';
import { useColors } from '@/shared/hooks/use-colors';
import { fonts } from '@/shared/design/theme';

type BigNumberInputProps = {
  value: number | null;
  onChange: (value: number | null) => void;
  accessibilityLabel: string;
  prefix?: string;
  suffix?: string;
  integer?: boolean;
  fontSize?: number;
  autoFocus?: boolean;
};

export function BigNumberInput({
  value,
  onChange,
  accessibilityLabel,
  prefix,
  suffix,
  integer = false,
  fontSize = 52,
  autoFocus = false,
}: BigNumberInputProps) {
  const colors = useColors();
  const [text, setText] = useState(value === null || value === 0 ? '' : formatNumber(value));
  const inSync = (parseDecimal(text) ?? 0) === (value ?? 0);
  const displayed = inSync ? text : formatNumber(value ?? 0);

  function change(next: string): void {
    const separator = decimalSeparator();
    const cleaned = integer
      ? next.replace(/\D/g, '')
      : next.replace(new RegExp(`[^\\d${separator}]`, 'g'), '');
    setText(cleaned);
    onChange(parseDecimal(cleaned));
  }

  return (
    <View className="flex-row items-baseline justify-center gap-2">
      {prefix ? (
        <Text className="font-sans-bold text-2xl text-muted-foreground">{prefix}</Text>
      ) : null}
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoFocus={autoFocus}
        keyboardType={integer ? 'number-pad' : 'decimal-pad'}
        maxLength={12}
        placeholder="0"
        placeholderTextColor={colors.mutedForeground3}
        selectionColor={colors.primary}
        style={{
          color: colors.foreground,
          fontFamily: fonts.extrabold,
          fontSize,
          letterSpacing: -1.5,
          minWidth: fontSize,
          padding: 0,
          textAlign: 'center',
        }}
        value={displayed}
        onChangeText={change}
      />
      {suffix ? (
        <Text className="font-sans-bold text-2xl text-muted-foreground">{suffix}</Text>
      ) : null}
    </View>
  );
}
