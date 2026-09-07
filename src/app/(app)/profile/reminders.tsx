import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import { ReminderTimeField } from '@/features/reminders/components/reminder-time-field';
import { useReminderPreferencesQuery } from '@/features/reminders/hooks/use-reminder-query';
import { useUpdateReminderPreferencesMutation } from '@/features/reminders/hooks/use-update-reminder-preferences-mutation';
import { getDeviceTimezone } from '@/features/reminders/services/device-timezone';
import { defaultReminderTime } from '@/features/reminders/services/reminder-presets';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function ReminderPreferencesScreen() {
  const preferencesQuery = useReminderPreferencesQuery();
  const updateMutation = useUpdateReminderPreferencesMutation();
  const [reminderTime, setReminderTime] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string>();

  const deviceTimezone = getDeviceTimezone();
  const savedTime = preferencesQuery.data?.reminderTime ?? defaultReminderTime;
  const currentTime = reminderTime ?? savedTime;
  const savedTimezone = preferencesQuery.data?.timezone;
  const timezoneChanged = Boolean(savedTimezone) && savedTimezone !== deviceTimezone;
  const hasChanges = currentTime !== savedTime || timezoneChanged;

  function save(): void {
    setServerError(undefined);
    // O fuso vai junto porque o usuário pode ter viajado desde o último salvamento.
    void updateMutation
      .mutateAsync({ reminderTime: currentTime, timezone: deviceTimezone })
      .then(() => {
        Alert.alert('Lembretes atualizados', 'Os próximos lembretes vão usar esse horário.');
        router.back();
      })
      .catch((error: unknown) => setServerError(getApiErrorMessage(error)));
  }

  return (
    <Screen background="inset" edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" />
      <ScrollView contentContainerClassName="grow gap-4 pb-6" showsVerticalScrollIndicator={false}>
        <ScreenHeader subtitle="Quando avisar sobre seus itens." title="Lembretes" />
        {preferencesQuery.isLoading ? (
          <LoadingState />
        ) : preferencesQuery.isError ? (
          <ErrorState
            error={preferencesQuery.error}
            onRetry={() => void preferencesQuery.refetch()}
          />
        ) : (
          <>
            <ReminderTimeField
              disabled={updateMutation.isPending}
              value={currentTime}
              onChange={setReminderTime}
            />
            <Card className="gap-1 px-4 py-3.5" variant="outlined">
              <Text className="font-sans-bold text-[12px] uppercase tracking-[0.3px] text-muted-foreground">
                Fuso horário
              </Text>
              <Text className="font-sans-bold text-[15px] text-foreground">{deviceTimezone}</Text>
              <Text className="mt-1 font-sans text-[13px] leading-5 text-muted-foreground">
                {timezoneChanged
                  ? `Salvo como ${savedTimezone}. Salve para passar a usar o fuso deste aparelho.`
                  : 'Detectado a partir deste aparelho.'}
              </Text>
            </Card>
            <FormError message={serverError} />
            <View className="flex-1" />
            <Button
              disabled={!hasChanges}
              label="Salvar"
              pending={updateMutation.isPending}
              onPress={save}
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
