import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { ReminderPreset } from '@/features/reminders/services/reminder-presets';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

export type ReminderWhenSelection = { kind: 'preset'; presetId: string } | { kind: 'custom' };

type ReminderWhenGridProps = {
  presets: ReminderPreset[];
  selection: ReminderWhenSelection;

  customHint?: string;
  onSelectPreset: (preset: ReminderPreset) => void;
  onPickCustom: () => void;
};

export function ReminderWhenGrid({
  presets,
  selection,
  customHint,
  onSelectPreset,
  onPickCustom,
}: ReminderWhenGridProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const customSelected = selection.kind === 'custom';

  return (
    <View className="flex-row flex-wrap gap-2.5">
      {presets.map((preset) => (
        <PresetCard
          disabled={preset.disabled}
          hint={preset.hint}
          key={preset.id}
          label={preset.label}
          selected={selection.kind === 'preset' && selection.presetId === preset.id}
          onPress={() => onSelectPreset(preset)}
        />
      ))}

      <Pressable
        accessibilityLabel={t('reminders:whenGrid.pickDate')}
        accessibilityRole="button"
        accessibilityState={{ selected: customSelected }}
        className={cn(
          'min-h-[64px] flex-1 basis-[45%] flex-row items-center gap-2 rounded-lg border-[1.5px] px-3.5 py-3 active:opacity-70',
          customSelected ? 'border-primary bg-accent' : 'border-transparent bg-secondary',
        )}
        onPress={onPickCustom}>
        <AppIcon
          colorClassName={customSelected ? 'accent-primary' : 'accent-foreground'}
          name="calendar"
          size={18}
        />
        <Text
          className={cn(
            'min-w-0 flex-1 font-sans-bold text-subhead',
            customSelected ? 'text-primary' : 'text-foreground',
          )}
          numberOfLines={2}>
          {customSelected && customHint ? customHint : t('reminders:whenGrid.pickDate')}
        </Text>
      </Pressable>
    </View>
  );
}

type PresetCardProps = {
  label: string;
  hint: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
};

function PresetCard({ label, hint, selected, disabled, onPress }: PresetCardProps) {
  return (
    <Pressable
      accessibilityLabel={`${label}, ${hint}`}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      className={cn(
        'min-h-[64px] flex-1 basis-[45%] justify-center gap-0.5 rounded-lg border-[1.5px] px-3.5 py-3 active:opacity-70',
        selected ? 'border-primary bg-accent' : 'border-transparent bg-secondary',
        disabled && 'opacity-45',
      )}
      disabled={disabled}
      onPress={onPress}>
      <Text
        className={cn(
          'font-sans-bold text-subhead',
          selected ? 'text-primary' : 'text-foreground',
        )}>
        {label}
      </Text>
      <Text
        className={cn('font-sans text-xs', selected ? 'text-primary' : 'text-muted-foreground')}>
        {hint}
      </Text>
    </Pressable>
  );
}
