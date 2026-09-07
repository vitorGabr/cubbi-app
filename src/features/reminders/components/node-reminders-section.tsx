import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { ReminderCard } from '@/features/reminders/components/reminder-card';
import { ReminderSheet } from '@/features/reminders/components/reminder-sheet';
import { useCancelReminderMutation } from '@/features/reminders/hooks/use-reminder-mutations';
import { useNodeRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { Spinner } from '@/shared/components/ui/spinner';
import { colors } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

type NodeRemindersSectionProps = {
  nodeId: string;
  nodeTitle: string;
  contextLabel?: string;
  /** Contador: cada incremento abre o sheet de novo lembrete (menu ⋮ do item). */
  openRequest?: number;
};

type SheetState = {
  visible: boolean;
  reminder?: Reminder;
  /** Remonta o sheet a cada abertura para o estado interno nascer do lembrete escolhido. */
  key: number;
};

/** Bloco "LEMBRETES" do detalhe do item, com o sheet de criar/editar. */
export function NodeRemindersSection({
  nodeId,
  nodeTitle,
  contextLabel,
  openRequest = 0,
}: NodeRemindersSectionProps) {
  const remindersQuery = useNodeRemindersQuery(nodeId);
  const cancelMutation = useCancelReminderMutation(nodeId);
  const [sheet, setSheet] = useState<SheetState>({ visible: false, key: 0 });
  // Estado derivado durante o render: cada novo `openRequest` abre o sheet uma única vez.
  const [handledRequest, setHandledRequest] = useState(openRequest);

  if (openRequest !== handledRequest) {
    setHandledRequest(openRequest);
    setSheet((current) => ({ visible: true, key: current.key + 1 }));
  }

  // Cancelado e concluído continuam vindo na resposta; a tela mostra só o que ainda vai disparar.
  const reminders = (remindersQuery.data ?? []).filter((reminder) => reminder.status === 'active');

  function open(reminder?: Reminder): void {
    setSheet((current) => ({ visible: true, reminder, key: current.key + 1 }));
  }

  function close(): void {
    setSheet((current) => ({ ...current, visible: false }));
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
    <View className="gap-2.5">
      <View className="flex-row items-center gap-2">
        <SectionTitle title="Lembretes" variant="overline" />
        {remindersQuery.isLoading ? <Spinner color={colors.mutedForeground3} size="sm" /> : null}
      </View>

      {reminders.length > 0 ? (
        <View className="gap-2">
          {reminders.map((reminder) => (
            <ReminderCard
              cancelPending={cancelMutation.isPending}
              key={reminder.id}
              reminder={reminder}
              onCancel={() => confirmCancel(reminder)}
              onPress={() => open(reminder)}
            />
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityLabel="Adicionar lembrete"
        accessibilityRole="button"
        className="flex-row items-center justify-center gap-2 rounded-lg border-[1.5px] border-dashed border-border-strong px-4 py-3.5 active:bg-secondary"
        onPress={() => open()}>
        <AppIcon color={colors.primary} name="bell" size={18} strokeWidth={2.4} />
        <Text className="font-sans-bold text-[15px] text-primary">Lembrar deste item</Text>
      </Pressable>

      <ReminderSheet
        contextLabel={contextLabel}
        key={sheet.key}
        nodeId={nodeId}
        nodeTitle={nodeTitle}
        reminder={sheet.reminder}
        visible={sheet.visible}
        onClose={close}
      />
    </View>
  );
}
