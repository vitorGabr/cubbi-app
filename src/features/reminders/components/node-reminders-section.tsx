import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

import { ReminderCard } from '@/features/reminders/components/reminder-card';
import { ReminderSheet } from '@/features/reminders/components/reminder-sheet';
import {
  useCancelReminderMutation,
  useCreateReminderMutation,
  useUpdateReminderMutation,
} from '@/features/reminders/hooks/use-reminder-mutations';
import {
  useNodeRemindersQuery,
  useReminderPreferencesQuery,
} from '@/features/reminders/hooks/use-reminder-query';
import type { Reminder, ReminderInput } from '@/features/reminders/types/reminder.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

type NodeRemindersSectionProps = {
  nodeId: string;
  nodeTitle: string;
  /** Espaço onde o item está guardado, só para dar contexto no cabeçalho do sheet. */
  contextLabel?: string;
};

/** Bloco "Lembrar deste item" da tela de detalhe. */
export function NodeRemindersSection({
  nodeId,
  nodeTitle,
  contextLabel,
}: NodeRemindersSectionProps) {
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | undefined>(undefined);
  const [sheetError, setSheetError] = useState<string | undefined>(undefined);

  const remindersQuery = useNodeRemindersQuery(nodeId);
  const preferencesQuery = useReminderPreferencesQuery();
  const createMutation = useCreateReminderMutation(nodeId);
  const updateMutation = useUpdateReminderMutation(nodeId);
  const cancelMutation = useCancelReminderMutation(nodeId);

  // Cancelado e concluído continuam vindo na resposta; a tela mostra só o que
  // ainda vai disparar.
  const reminders = (remindersQuery.data ?? []).filter((reminder) => reminder.status === 'active');

  function openSheet(reminder?: Reminder): void {
    setEditingReminder(reminder);
    setSheetError(undefined);
    setSheetVisible(true);
  }

  function handleSubmit(input: ReminderInput): void {
    setSheetError(undefined);

    const request = editingReminder
      ? updateMutation.mutateAsync({ reminderId: editingReminder.id, input })
      : createMutation.mutateAsync(input);

    void request
      .then(() => {
        setSheetVisible(false);
        setEditingReminder(undefined);
      })
      .catch((error: unknown) => setSheetError(getApiErrorMessage(error)));
  }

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
          <ActivityIndicator color={colors.mutedForeground3} size="small" />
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
              onPress={() => openSheet(reminder)}
            />
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityLabel="Adicionar lembrete"
        accessibilityRole="button"
        className="mt-3 flex-row items-center justify-center gap-2.5 rounded-xl border border-dashed border-accent-border px-4 py-5 active:bg-accent"
        onPress={() => openSheet()}>
        <AppIcon color={colors.primary} name="add" size={20} strokeWidth={2.6} />
        <Text className="font-sans-bold text-[16px] text-accent-foreground">
          Adicionar lembrete
        </Text>
      </Pressable>

      <ReminderSheet
        contextLabel={contextLabel}
        errorMessage={sheetError}
        nodeTitle={nodeTitle}
        pending={createMutation.isPending || updateMutation.isPending}
        reminder={editingReminder}
        reminderTime={preferencesQuery.data?.reminderTime}
        visible={sheetVisible}
        onClose={() => {
          setSheetVisible(false);
          setEditingReminder(undefined);
        }}
        onSubmit={handleSubmit}
      />
    </View>
  );
}
