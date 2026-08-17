import { router } from 'expo-router';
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
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function ReminderPreferencesScreen() {
  const preferencesQuery = useReminderPreferencesQuery();
  const updateMutation = useUpdateReminderPreferencesMutation();
  const [reminderTime, setReminderTime] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | undefined>(undefined);

  const deviceTimezone = getDeviceTimezone();
  const savedTime = preferencesQuery.data?.reminderTime ?? defaultReminderTime;
  const currentTime = reminderTime ?? savedTime;
  const savedTimezone = preferencesQuery.data?.timezone;
  const timezoneChanged = Boolean(savedTimezone) && savedTimezone !== deviceTimezone;
  const hasChanges = currentTime !== savedTime || timezoneChanged;

  function save(): void {
    setServerError(undefined);

    // O fuso vai junto porque o usuário pode ter viajado desde o último
    // salvamento; o servidor agenda o disparo no fuso que receber.
    void updateMutation
      .mutateAsync({ reminderTime: currentTime, timezone: deviceTimezone })
      .then(() => {
        Alert.alert('Lembretes atualizados', 'Os próximos lembretes vão usar esse horário.');
        router.back();
      })
      .catch((error: unknown) => setServerError(getApiErrorMessage(error)));
  }

  return (
    <Screen contentClassName="px-0">
      <View className="px-6">
        <ScreenHeader subtitle="quando avisar sobre seus itens" title="Lembretes" />
      </View>

      <ScrollView contentContainerClassName="grow gap-5 px-6 pb-8 pt-4">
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

            <View className="gap-1 rounded-xl bg-background px-4 py-4">
              <Text className="font-sans-bold text-[11px] uppercase text-muted-foreground-3">
                Fuso horário
              </Text>
              <Text className="font-sans-bold text-[15px] text-foreground">{deviceTimezone}</Text>
              <Text className="mt-1 font-sans text-[13px] leading-5 text-muted-foreground-2">
                {timezoneChanged
                  ? `Salvo como ${savedTimezone}. Salve para passar a usar o fuso deste aparelho.`
                  : 'Detectado a partir deste aparelho.'}
              </Text>
            </View>

            <FormError message={serverError} />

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
