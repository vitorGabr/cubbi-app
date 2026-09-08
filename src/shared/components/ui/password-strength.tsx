import { View } from 'react-native';

import { passwordStrength } from '@/shared/components/ui/password-strength-utils';
import { cn } from '@/shared/lib/cn';

const SEGMENTS = 4;

export function PasswordStrength({ password }: { password: string }) {
  const filled = passwordStrength(password);

  return (
    <View
      accessibilityLabel={`Força da senha: ${filled} de ${SEGMENTS}`}
      className="flex-row gap-1.5 px-0.5">
      {Array.from({ length: SEGMENTS }, (_, index) => (
        <View
          key={index}
          className={cn('h-1 flex-1 rounded-full', index < filled ? 'bg-primary' : 'bg-border')}
        />
      ))}
    </View>
  );
}
