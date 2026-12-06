import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AddMenuSheet } from '@/features/command/components/add-menu-sheet';
import {
  type AddAction,
  type ItemPickerPurpose,
  planAddAction,
} from '@/features/command/services/add-actions';
import { LoanItemPickerSheet } from '@/features/loans/components/loan-item-picker-sheet';
import { trailLabel } from '@/features/nodes/services/location-trail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { ReminderSheet } from '@/features/reminders/components/reminder-sheet';

type PickerState = {
  purpose: ItemPickerPurpose;
  visible: boolean;
};

const PICKER_TITLE_KEYS = {
  reminder: 'addMenu.reminderPicker',
  loan: 'addMenu.loanPicker',
} as const satisfies Record<ItemPickerPurpose, string>;

export function useAddMenu() {
  const { t } = useTranslation('nodes');
  const [menuVisible, setMenuVisible] = useState(false);
  const [picker, setPicker] = useState<PickerState>({ purpose: 'loan', visible: false });
  const [reminderItem, setReminderItem] = useState<NodeListItem | null>(null);
  const pickedForReminder = useRef<NodeListItem | null>(null);

  function runAction(action: AddAction): void {
    const plan = planAddAction(action);
    if (plan.kind === 'navigate') {
      router.push(plan.href);
      return;
    }
    setPicker({ purpose: plan.purpose, visible: true });
  }

  function selectItem(node: NodeListItem): void {
    setPicker((current) => ({ ...current, visible: false }));
    if (picker.purpose === 'loan') {
      router.push(`/nodes/${node.id}/lend`);
      return;
    }
    pickedForReminder.current = node;
  }

  const sheets = (
    <>
      <AddMenuSheet
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        onSelect={runAction}
      />
      <LoanItemPickerSheet
        title={t(PICKER_TITLE_KEYS[picker.purpose])}
        visible={picker.visible}
        onClose={() => {
          setPicker((current) => ({ ...current, visible: false }));
          setReminderItem(pickedForReminder.current);
          pickedForReminder.current = null;
        }}
        onSelect={selectItem}
      />
      {reminderItem ? (
        <ReminderSheet
          contextLabel={trailLabel(reminderItem.ancestors)}
          key={reminderItem.id}
          nodeId={reminderItem.id}
          nodeTitle={reminderItem.title}
          visible
          onClose={() => setReminderItem(null)}
        />
      ) : null}
    </>
  );

  return { open: () => setMenuVisible(true), run: runAction, sheets };
}
