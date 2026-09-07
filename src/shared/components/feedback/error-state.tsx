import { EmptyState } from 'panelui-native/components/empty-state';
import { Text } from 'panelui-native/primitives/text';

import { Button } from '@/shared/components/ui/button';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ErrorStateProps = {
  error: unknown;
  onRetry?: () => void;
};

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <EmptyState>
      <EmptyState.Header>
        <EmptyState.Media className="h-16 w-16 -rotate-4 rounded-xl bg-destructive-soft">
          <Text className="text-destructive" size="3xl" weight="bold">
            !
          </Text>
        </EmptyState.Media>
        <EmptyState.Title>Algo deu errado</EmptyState.Title>
        <EmptyState.Description>{getApiErrorMessage(error)}</EmptyState.Description>
      </EmptyState.Header>
      {onRetry ? (
        <EmptyState.Content>
          <Button className="px-8" label="Tentar novamente" onPress={onRetry} />
        </EmptyState.Content>
      ) : null}
    </EmptyState>
  );
}
