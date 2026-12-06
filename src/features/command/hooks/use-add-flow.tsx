import { router } from 'expo-router';
import { type ReactElement, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { type AddAction, AddSheet } from '@/features/command/components/add-sheet';
import { ItemPickerSheet } from '@/features/nodes/components/item-picker-sheet';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { ReminderSheet } from '@/features/reminders/components/reminder-sheet';

type AddFlowStep = 'menu' | 'pick' | 'reminder';
export type PickPurpose = 'reminder' | 'loan';

export type AddFlow = {
  open: () => void;
  pickItemFor: (purpose: PickPurpose) => void;
  sheets: ReactElement;
};

export function useAddFlow(): AddFlow {
  const { t } = useTranslation(['command', 'loans']);
  const [step, setStep] = useState<AddFlowStep | null>(null);
  const [purpose, setPurpose] = useState<PickPurpose>('reminder');
  const [reminderNode, setReminderNode] = useState<NodeListItem>();

  function closeStep(closing: AddFlowStep): void {
    setStep((current) => (current === closing ? null : current));
  }

  function pickItemFor(next: PickPurpose): void {
    setPurpose(next);
    setStep('pick');
  }

  function select(action: AddAction): void {
    switch (action) {
      case 'camera':
      case 'gallery':
        setStep(null);
        router.push({ pathname: '/nodes/create', params: { start: action } });
        return;
      case 'environment':
        setStep(null);
        router.push('/environments/new');
        return;
      case 'reminder':
      case 'loan':
        pickItemFor(action);
        return;
    }
  }

  function pick(node: NodeListItem): void {
    if (purpose === 'loan') {
      setStep(null);
      router.push(`/nodes/${node.id}/lend`);
      return;
    }
    setReminderNode(node);
    setStep('reminder');
  }

  return {
    open: () => setStep('menu'),
    pickItemFor,
    sheets: (
      <>
        <AddSheet visible={step === 'menu'} onClose={() => closeStep('menu')} onSelect={select} />
        <ItemPickerSheet
          title={purpose === 'loan' ? t('loans:picker.title') : t('command:add.reminderPicker')}
          visible={step === 'pick'}
          onClose={() => closeStep('pick')}
          onSelect={pick}
        />
        {reminderNode ? (
          <ReminderSheet
            contextLabel={reminderNode.ancestors[0]?.title}
            key={reminderNode.id}
            nodeId={reminderNode.id}
            nodeTitle={reminderNode.title}
            visible={step === 'reminder'}
            onClose={() => closeStep('reminder')}
          />
        ) : null}
      </>
    ),
  };
}
