import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import {
  ENVIRONMENT_ICONS,
  type EnvironmentIconName,
  Glyph,
  glyphTintFor,
} from '@/shared/components/ui/glyph';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';

type EnvironmentIconPickerProps = {
  value: EnvironmentIconName;
  onChange: (icon: EnvironmentIconName) => void;
  errorMessage?: string;
};

export function EnvironmentIconPicker({
  value,
  onChange,
  errorMessage,
}: EnvironmentIconPickerProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View className="gap-2.5">
      <Text className="font-sans-semibold text-footnote text-muted-foreground">
        {t('nodes:environments.form.iconLabel')}
      </Text>
      <View className="flex-row flex-wrap gap-3">
        {ENVIRONMENT_ICONS.map((entry) => {
          const selected = entry.name === value;
          return (
            <Pressable
              accessibilityLabel={entry.name.replace(/-/g, ' ')}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              key={entry.name}
              className={cn(
                'h-16 w-16 items-center justify-center rounded-2xl border-2 active:opacity-80',
                tintBackgroundClass[glyphTintFor(entry.name)],
                selected ? 'border-primary' : 'border-transparent',
              )}
              onPress={() => onChange(entry.name)}>
              <Glyph name={entry.name} size={28} />
              {selected ? (
                <View className="absolute right-1.5 top-1.5 h-5 w-5 items-center justify-center rounded-full bg-primary">
                  <AppIcon
                    colorClassName="accent-primary-foreground"
                    name="check"
                    size={12}
                    strokeWidth={3}
                  />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {errorMessage ? (
        <Text className="font-sans-medium text-footnote text-destructive-foreground">
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}
