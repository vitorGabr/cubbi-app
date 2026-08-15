import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type NodeCreateProgressProps = {
  step: 1 | 2 | 3;
  inverse?: boolean;
  onBack: () => void;
};

export function NodeCreateProgress({ step, inverse = false, onBack }: NodeCreateProgressProps) {
  const iconColor = inverse ? colors.primaryForeground : colors.mutedForeground;

  return (
    <View className="flex-row items-center gap-3.5 py-4">
      <Pressable
        accessibilityLabel={step === 1 ? 'Fechar cadastro' : 'Voltar para a etapa anterior'}
        accessibilityRole="button"
        className={cn(
          'h-10 w-10 items-center justify-center rounded-full active:opacity-70',
          inverse ? 'bg-white/15' : 'bg-muted',
        )}
        hitSlop={8}
        onPress={onBack}>
        <AppIcon
          color={iconColor}
          name={step === 1 ? 'close' : 'back'}
          size={19}
          strokeWidth={2.6}
        />
      </Pressable>

      <View className="min-w-0 flex-1 flex-row gap-1.5">
        {[1, 2, 3].map((item) => (
          <View
            className={cn(
              'h-1 flex-1 rounded-full',
              item <= step ? 'bg-primary' : inverse ? 'bg-white/25' : 'bg-border-soft',
            )}
            key={item}
          />
        ))}
      </View>

      <Text
        className={cn(
          'w-8 font-sans-bold text-sm',
          inverse ? 'text-white/70' : 'text-muted-foreground-3',
        )}>
        {step}/3
      </Text>
    </View>
  );
}
