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
    <View className="flex-row flex-wrap gap-3">
      {presets.map((preset) => {
        const selected = selection.kind === 'preset' && selection.presetId === preset.id;

        return (
          <PresetCard
            disabled={preset.disabled}
            hint={preset.hint}
            key={preset.id}
            label={preset.label}
            selected={selected}
            onPress={() => onSelectPreset(preset)}
          />
        );
      })}

      <Pressable
        accessibilityLabel="Escolher data"
        accessibilityRole="button"
        accessibilityState={{ selected: customSelected }}
        className={cn(
          'min-h-[86px] flex-1 basis-[45%] flex-row items-center justify-center gap-2.5 rounded-xl border px-4 py-4 active:opacity-70',
          customSelected ? 'border-primary bg-accent' : 'border-transparent bg-background',
        )}
        onPress={onPickCustom}>
        <AppIcon
          color={customSelected ? colors.primary : colors.foreground}
          name="calendar"
          size={19}
        />
        <View className="min-w-0 flex-1">
          <Text
            className={cn(
              'font-sans-bold text-[16px]',
              customSelected ? 'text-primary' : 'text-foreground',
            )}
            numberOfLines={2}>
            {customSelected && customHint ? customHint : 'Escolher data'}
          </Text>
        </View>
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
        'min-h-[86px] flex-1 basis-[45%] justify-center rounded-xl border px-4 py-4 active:opacity-70',
        selected ? 'border-primary bg-accent' : 'border-transparent bg-background',
        disabled && 'opacity-45',
      )}
      disabled={disabled}
      onPress={onPress}>
      <Text
        className={cn('font-sans-bold text-[17px]', selected ? 'text-primary' : 'text-foreground')}>
        {label}
      </Text>
      <Text
        className={cn(
          'mt-1 font-sans text-[14px]',
          selected ? 'text-accent-foreground' : 'text-muted-foreground-3',
        )}>
        {hint}
      </Text>
    </Pressable>
  );
}
