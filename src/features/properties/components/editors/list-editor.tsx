import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { ValueEditorProps } from '@/features/properties/components/editors/editor.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { cn } from '@/shared/lib/cn';

const MAX_OPTIONS = 12;

export function ListEditor({ value, onChange }: ValueEditorProps<'list'>) {
  const { t } = useTranslation('properties');
  const [mutedForeground3Color, foregroundColor] = useCSSVariable([
    '--color-muted-foreground-3',
    '--color-foreground',
  ]) as string[];
  const [option, setOption] = useState('');
  const candidate = option.trim();
  const canAdd =
    candidate.length > 0 &&
    value.options.length < MAX_OPTIONS &&
    !value.options.includes(candidate);

  function add(): void {
    if (!canAdd) return;
    onChange({
      ...value,
      options: [...value.options, candidate],
      selected: value.selected ?? candidate,
    });
    setOption('');
  }

  function remove(removed: string): void {
    const options = value.options.filter((current) => current !== removed);
    onChange({
      ...value,
      options,
      selected: value.selected === removed ? (options[0] ?? null) : value.selected,
    });
  }

  return (
    <View className="gap-2.5">
      <SectionTitle title={t('editors.list.options')} variant="overline" />
      <View className="flex-row flex-wrap gap-2">
        {value.options.map((current) => {
          const selected = current === value.selected;

          return (
            <View
              className={cn(
                'h-10 flex-row items-center rounded-full pl-4 pr-1.5',
                selected ? 'bg-primary' : 'bg-secondary',
              )}
              key={current}>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => onChange({ ...value, selected: current })}>
                <Text
                  className={cn(
                    'font-sans-semibold text-subhead',
                    selected ? 'text-primary-foreground' : 'text-foreground',
                  )}>
                  {current}
                </Text>
              </Pressable>
              <Pressable
                accessibilityLabel={t('editors.list.removeOption', { option: current })}
                accessibilityRole="button"
                className="h-8 w-8 items-center justify-center"
                hitSlop={4}
                onPress={() => remove(current)}>
                <AppIcon
                  colorClassName={
                    selected ? 'accent-primary-foreground' : 'accent-muted-foreground'
                  }
                  name="close"
                  size={14}
                />
              </Pressable>
            </View>
          );
        })}
      </View>
      <View className="h-12 flex-row items-center gap-2 rounded-md border-[1.5px] border-dashed border-border-strong pl-4 pr-2">
        <TextInput
          accessibilityLabel={t('editors.list.newOption')}
          maxLength={40}
          placeholder={t('editors.list.addOption')}
          placeholderTextColor={mutedForeground3Color}
          returnKeyType="done"
          style={{ color: foregroundColor, flex: 1, fontSize: 15, padding: 0 }}
          submitBehavior="submit"
          value={option}
          onChangeText={setOption}
          onSubmitEditing={add}
        />
        <Pressable
          accessibilityLabel={t('editors.list.addOption')}
          accessibilityRole="button"
          className={cn('h-8 w-8 items-center justify-center', !canAdd && 'opacity-40')}
          disabled={!canAdd}
          onPress={add}>
          <AppIcon colorClassName="accent-primary" name="add" size={18} />
        </Pressable>
      </View>
    </View>
  );
}
