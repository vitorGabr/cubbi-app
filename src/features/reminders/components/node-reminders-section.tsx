import { router } from 'expo-router';
import { Spinner } from 'panelui-native/components/spinner';
import { Alert, Pressable, Text, View } from 'react-native';

import { ReminderCard } from '@/features/reminders/components/reminder-card';
import { useCancelReminderMutation } from '@/features/reminders/hooks/use-reminder-mutations';
import { useNodeRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

type NodeRemindersSectionProps = {
  nodeId: string;
};

/** Bloco "Lembrar deste item" da tela de detalhe. */
export function NodeRemindersSection({ nodeId }: NodeRemindersSectionProps) {
  const remindersQuery = useNodeRemindersQuery(nodeId);
  const cancelMutation = useCancelReminderMutation(nodeId);

  // Cancelado e concluído continuam vindo na resposta; a tela mostra só o que
  // ainda vai disparar.
  const reminders = (remindersQuery.data ?? []).filter((reminder) => reminder.status === 'active');

  function confirmCancel(reminder: Reminder): void {
    Alert.alert('Remover lembrete?', 'Você deixará de receber o aviso deste item.', [
      { text: 'Manter', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          void cancelMutation
            .mutateAsync(reminder.id)
            .catch((error: unknown) =>
              Alert.alert('Não foi possível remover', getApiErrorMessage(error)),
            );
        },
      },
    ]);
  }

  return (
    <View className="mt-6">
      <View className="flex-row items-center gap-2.5">
        <AppIcon color={colors.primary} name="bell" size={20} strokeWidth={2.4} />
        <Text className="font-sans-bold text-[17px] text-foreground">Lembrar deste item</Text>
        {remindersQuery.isLoading ? (
          <Spinner className="border-border border-t-muted-foreground-3" size="sm" />
        ) : null}
      </View>

      {reminders.length > 0 ? (
        <View className="mt-3 gap-2">
          {reminders.map((reminder) => (
            <ReminderCard
              cancelPending={cancelMutation.isPending}
              key={reminder.id}
              reminder={reminder}
              onCancel={() => confirmCancel(reminder)}
              onPress={() =>
                router.push({
                  pathname: '/nodes/[node-id]/reminder',
                  params: { 'node-id': nodeId, reminderId: reminder.id },
                })
              }
            />
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityLabel="Adicionar lembrete"
        accessibilityRole="button"
        className="mt-3 flex-row items-center justify-center gap-2.5 rounded-xl border border-dashed border-accent-border px-4 py-5 active:bg-accent"
        onPress={() => router.push(`/nodes/${nodeId}/reminder`)}>
        <AppIcon color={colors.primary} name="add" size={20} strokeWidth={2.6} />
        <Text className="font-sans-bold text-[16px] text-accent-foreground">
          Adicionar lembrete
        </Text>
      </Pressable>
    </View>
  );
}
