import { Pressable, Text, View } from 'react-native';

import type { ReminderPreset } from '@/features/reminders/services/reminder-presets';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

export type ReminderWhenSelection = { kind: 'preset'; presetId: string } | { kind: 'custom' };

type ReminderWhenGridProps = {
  presets: ReminderPreset[];
  selection: ReminderWhenSelection;
  /** Rótulo da data escolhida à mão; sem ela o cartão mostra "Escolher data". */
  customHint?: string;
  onSelectPreset: (preset: ReminderPreset) => void;
  onPickCustom: () => void;
};

/** Grade 2×2 do bloco "QUANDO": três atalhos + o cartão que abre o calendário. */
export function ReminderWhenGrid({
  presets,
  selection,
  customHint,
  onSelectPreset,
  onPickCustom,
}: ReminderWhenGridProps) {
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
        accessibilityLabel="Escolher data"
        accessibilityRole="button"
        accessibilityState={{ selected: customSelected }}
        className={cn(
          'min-h-[64px] flex-1 basis-[45%] flex-row items-center gap-2 rounded-lg border-[1.5px] px-3.5 py-3 active:opacity-70',
          customSelected ? 'border-primary bg-accent' : 'border-transparent bg-secondary',
        )}
        onPress={onPickCustom}>
        <AppIcon
          color={customSelected ? colors.primary : colors.foreground}
          name="calendar"
          size={18}
        />
        <Text
          className={cn(
            'min-w-0 flex-1 font-sans-bold text-[15px]',
            customSelected ? 'text-primary' : 'text-foreground',
          )}
          numberOfLines={2}>
          {customSelected && customHint ? customHint : 'Escolher data'}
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
        className={cn('font-sans-bold text-[15px]', selected ? 'text-primary' : 'text-foreground')}>
        {label}
      </Text>
      <Text
        className={cn(
          'font-sans text-[12px]',
          selected ? 'text-primary' : 'text-muted-foreground',
        )}>
        {hint}
      </Text>
    </Pressable>
  );
}
