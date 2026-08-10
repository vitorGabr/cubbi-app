import { Text, View } from 'react-native';

import { Button } from '@/shared/components/ui/button';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ErrorStateProps = {
  error: unknown;
  onRetry?: () => void;
};

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-5 px-6 py-12">
      <View className="h-16 w-16 -rotate-4 items-center justify-center rounded-tile bg-danger-soft">
        <Text className="font-jakarta-extrabold text-3xl text-danger">!</Text>
      </View>
      <View className="gap-1.5">
        <Text className="text-center font-jakarta-extrabold text-lg text-ink">Algo deu errado</Text>
        <Text className="max-w-xs text-center font-jakarta text-[13px] leading-5 text-muted">
          {getApiErrorMessage(error)}
        </Text>
      </View>
      {onRetry && <Button className="px-8" label="Tentar novamente" onPress={onRetry} />}
    </View>
  );
}
