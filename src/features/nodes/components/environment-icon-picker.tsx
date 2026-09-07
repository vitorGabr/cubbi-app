import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import {
  ENVIRONMENT_ICONS,
  type EnvironmentIconName,
  Icon3D,
} from '@/shared/components/ui/icon-3d';
import { colors } from '@/shared/design/theme';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';

type EnvironmentIconPickerProps = {
  value: EnvironmentIconName;
  onChange: (icon: EnvironmentIconName) => void;
  errorMessage?: string;
};

/** Grade de ícones 3D para o ambiente. A cor do card vem junto com o ícone. */
export function EnvironmentIconPicker({
  value,
  onChange,
  errorMessage,
}: EnvironmentIconPickerProps) {
  return (
    <View className="gap-2.5">
      <Text className="font-sans-semibold text-[13px] text-muted-foreground">
        Ícone do ambiente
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
                'h-[76px] w-[76px] items-center justify-center rounded-xl border-2 active:opacity-80',
                tintBackgroundClass[entry.tint],
                selected ? 'border-primary' : 'border-transparent',
              )}
              onPress={() => onChange(entry.name)}>
              <Icon3D name={entry.name} size={48} />
              {selected ? (
                <View className="absolute right-1.5 top-1.5 h-5 w-5 items-center justify-center rounded-full bg-primary">
                  <AppIcon
                    color={colors.primaryForeground}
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
        <Text className="font-sans-medium text-[13px] text-destructive-foreground">
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}
