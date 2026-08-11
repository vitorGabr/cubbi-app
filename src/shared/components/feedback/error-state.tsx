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
      <View className="h-16 w-16 -rotate-4 items-center justify-center rounded-xl bg-destructive-muted">
        <Text className="font-sans-extrabold text-3xl text-destructive">!</Text>
      </View>
      <View className="gap-1.5">
        <Text className="text-center font-sans-extrabold text-lg text-foreground">
          Algo deu errado
        </Text>
        <Text className="max-w-xs text-center font-sans text-[13px] leading-5 text-muted-foreground-2">
          {getApiErrorMessage(error)}
        </Text>
      </View>
      {onRetry && <Button className="px-8" label="Tentar novamente" onPress={onRetry} />}
    </View>
  );
}
