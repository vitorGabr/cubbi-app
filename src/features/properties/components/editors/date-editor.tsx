import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useUniwind } from 'uniwind';

import type { ValueEditorProps } from '@/features/properties/components/editors/editor.types';
import { WARRANTY_YEARS } from '@/features/properties/services/property-catalog';
import { addYears, fromIsoDate, toIsoDate } from '@/features/properties/services/property-rules';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { useColors } from '@/shared/hooks/use-colors';
import { intlLocale } from '@/shared/i18n/intl';
import { useLocale } from '@/shared/i18n/use-locale';
import { formatCompactDate } from '@/shared/lib/date';

export type DateShortcutOrigin = { date: string; isPurchaseDate: boolean };

type DateEditorProps = ValueEditorProps<'date'> & {
  caption: string;
  shortcutsFrom?: DateShortcutOrigin;
  reminderHint?: string;
};

export function DateEditor({
  value,
  onChange,
  caption,
  shortcutsFrom,
  reminderHint,
}: DateEditorProps) {
  const { t } = useTranslation('properties');
  const locale = useLocale();
  const colors = useColors();
  const { theme } = useUniwind();
  const [pickerVisible, setPickerVisible] = useState(false);

  function pick(date: Date | undefined): void {
    if (date) {
      onChange({ type: 'date', date: toIsoDate(date) });
    }
  }

  function openPicker(): void {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: fromIsoDate(value.date),
        mode: 'date',
        onValueChange: (_event, date) => pick(date),
      });
      return;
    }
    setPickerVisible((visible) => !visible);
  }

  return (
    <View className="gap-4">
      <View className="items-center">
        <Text className="font-sans-semibold text-footnote text-muted-foreground">{caption}</Text>
        <Text className="mt-0.5 font-sans-extrabold text-5xl tracking-tighter text-foreground">
          {formatCompactDate(value.date)}
        </Text>
      </View>

      {shortcutsFrom ? (
        <View className="gap-2.5">
          <SectionTitle title={t('editors.date.shortcuts')} variant="overline" />
          <ScrollView
            horizontal
            contentContainerClassName="gap-2"
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}>
            {WARRANTY_YEARS.map((years) => {
              const date = addYears(shortcutsFrom.date, years);

              return (
                <Chip
                  key={years}
                  label={t('editors.date.years', { count: years })}
                  selected={date === value.date}
                  onPress={() => onChange({ type: 'date', date })}
                />
              );
            })}
          </ScrollView>
          <Text className="font-sans text-xs text-muted-foreground-2">
            {shortcutsFrom.isPurchaseDate
              ? t('editors.date.fromPurchaseDate', {
                  date: formatCompactDate(shortcutsFrom.date),
                })
              : t('editors.date.fromToday')}
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        className="flex-row items-center gap-3 rounded-lg bg-secondary px-4 py-3.5 active:bg-surface-tertiary"
        onPress={openPicker}>
        <AppIcon colorClassName="accent-foreground" name="calendar" size={18} />
        <Text className="flex-1 font-sans-bold text-subhead text-foreground">
          {shortcutsFrom ? t('editors.date.pickAnother') : t('editors.date.pick')}
        </Text>
        <AppIcon
          colorClassName="accent-muted-foreground-2"
          name={pickerVisible ? 'chevron-down' : 'chevron-right'}
          size={14}
        />
      </Pressable>

      {reminderHint ? (
        <View className="flex-row items-center gap-2 px-1">
          <AppIcon colorClassName="accent-primary" name="bell" size={14} />
          <Text className="flex-1 font-sans text-xs text-muted-foreground">{reminderHint}</Text>
        </View>
      ) : null}

      {pickerVisible ? (
        <DateTimePicker
          accentColor={colors.primary}
          display="inline"
          locale={intlLocale(locale)}
          mode="date"
          themeVariant={theme}
          value={fromIsoDate(value.date)}
          onValueChange={(_event, date) => pick(date)}
        />
      ) : null}
    </View>
  );
}
