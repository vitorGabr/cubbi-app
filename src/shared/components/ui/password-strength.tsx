import { View } from 'react-native';

import { cn } from '@/shared/lib/cn';

const SEGMENTS = 4;

/**
 * Pontuação simples e previsível: comprimento, letras + números, caractere especial,
 * 12+ caracteres. Não é validação — o schema Zod continua sendo a regra.
 */
export function passwordStrength(password: string): number {
  if (password.length === 0) {
    return 0;
  }
  let score = 0;
  if (password.length >= 8) {
    score += 1;
  }
  if (/[a-zA-Z]/.test(password) && /\d/.test(password)) {
    score += 1;
  }
  if (/[^a-zA-Z0-9]/.test(password)) {
    score += 1;
  }
  if (password.length >= 12) {
    score += 1;
  }
  return Math.max(1, score);
}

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
