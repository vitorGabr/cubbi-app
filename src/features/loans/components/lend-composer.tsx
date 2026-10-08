import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { LendContactPicker } from '@/features/loans/components/lend-contact-picker';
import { LendDuePicker } from '@/features/loans/components/lend-due-picker';
import { LendItemCard } from '@/features/loans/components/lend-item-card';
import { LendToggleRow } from '@/features/loans/components/lend-toggle-row';
import { useLendForm } from '@/features/loans/hooks/use-lend-form';
import { formatReminderMoment, loanPathLabel } from '@/features/loans/services/loan-display';
import { useNodeDetailsQuery } from '@/features/nodes/hooks/use-node-query';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { parentTrail } from '@/features/nodes/services/location-trail';
import type { NodeDetails } from '@/features/nodes/types/node.types';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { Spinner } from '@/shared/components/ui/spinner';
import { getApiErrorMessage } from '@/shared/services/api-error';

type LendComposerProps = {
  nodeId: string;
  edges: ('top' | 'bottom' | 'left' | 'right')[];
  onClose: () => void;
};

export function LendComposer({ nodeId, edges, onClose }: LendComposerProps) {
  const { t } = useTranslation(['loans', 'common']);
  const detailsQuery = useNodeDetailsQuery(nodeId);

  return (
    <Screen edges={edges}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1">
        <View className="flex-row items-center justify-between pb-3 pt-5">
          <Text className="min-w-0 flex-1 font-sans-extrabold text-xl text-foreground">
            {t('loans:lend.title')}
          </Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onClose}>
            <Text className="font-sans-semibold text-subhead text-primary">
              {t('common:cancel')}
            </Text>
          </Pressable>
        </View>
        {detailsQuery.data ? (
          <LendForm details={detailsQuery.data} onClose={onClose} />
        ) : (
          <View className="flex-1 items-center justify-center">
            {detailsQuery.error ? (
              <FormError message={getApiErrorMessage(detailsQuery.error)} />
            ) : (
              <Spinner />
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

type LendFormProps = {
  details: NodeDetails;
  onClose: () => void;
};

function LendForm({ details, onClose }: LendFormProps) {
  const { t } = useTranslation('loans');
  const { node, path } = details;
  const form = useLendForm({ nodeId: node.id, nodeTitle: node.title, onDone: onClose });

  return (
    <>
      <ScrollView
        contentContainerClassName="gap-5 pb-4 pt-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <LendItemCard
          icon={itemIconOf(node)}
          path={loanPathLabel(parentTrail(path))}
          title={node.title}
        />
        <LendContactPicker
          contacts={form.contacts}
          customName={form.customName}
          selectedKey={form.selectedKey}
          onCustomName={form.setCustomName}
          onSelect={form.setSelectedKey}
        />
        <LendDuePicker
          choice={form.dueChoice}
          customDate={form.customDate}
          now={form.now}
          pickerVisible={form.datePickerVisible}
          onChoose={form.selectDue}
          onConfirmDate={form.confirmCustomDate}
          onPickerVisible={form.setDatePickerVisible}
        />
        <View>
          {form.reminderAt ? (
            <LendToggleRow
              hint={formatReminderMoment(form.reminderAt)}
              title={t('lend.remind')}
              value={form.remindEnabled}
              onChange={form.setRemindEnabled}
            />
          ) : null}
          <LendToggleRow
            hint={t('lend.notifyHint')}
            title={
              form.borrowerName
                ? t('lend.notifyNamed', { name: form.borrowerName })
                : t('lend.notify')
            }
            value={form.notifyEnabled}
            onChange={form.setNotifyEnabled}
          />
        </View>
        <FormError message={form.error ? getApiErrorMessage(form.error) : undefined} />
      </ScrollView>
      <View className="pb-2 pt-2">
        <Button
          disabled={!form.canSubmit}
          label={t('lend.submit')}
          pending={form.pending}
          onPress={form.submit}
        />
      </View>
    </>
  );
}
