import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
};

export function Stepper({ value, onChange, min = 0, max = 999_999, label }: StepperProps) {
  const { t } = useTranslation('ui');
  const steps = [
    {
      icon: 'minus',
      next: value - 1,
      name: t('stepper.decrease', { label: label.toLowerCase() }),
      raised: false,
    },
    {
      icon: 'add',
      next: value + 1,
      name: t('stepper.increase', { label: label.toLowerCase() }),
      raised: true,
    },
  ] as const;

  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="adjustable"
      accessibilityValue={{ min, max, now: value }}
      className="flex-row items-center gap-0.5 rounded-md bg-secondary p-0.75">
      {steps.map((step, index) => {
        const disabled = step.next < min || step.next > max;

        return (
          <View className="flex-row items-center gap-0.5" key={step.icon}>
            {index === 1 ? (
              <Text className="min-w-6 text-center font-sans-extrabold text-subhead text-foreground">
                {value}
              </Text>
            ) : null}
            <Pressable
              accessibilityLabel={step.name}
              accessibilityRole="button"
              className={cn(
                'h-8.5 w-8.5 items-center justify-center rounded-sm active:opacity-70',
                step.raised && 'border border-border bg-card',
                disabled && 'opacity-40',
              )}
              disabled={disabled}
              hitSlop={4}
              onPress={() => {
                haptics.selection();
                onChange(step.next);
              }}>
              <AppIcon colorClassName="accent-foreground" name={step.icon} size={16} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
