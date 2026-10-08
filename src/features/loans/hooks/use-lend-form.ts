import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { loanContactsQueryOptions } from '@/features/loans/hooks/loan.query-options';
import { useCreateLoanMutation } from '@/features/loans/hooks/use-loan-mutations';
import { lendMessage } from '@/features/loans/services/loan-display';
import {
  type DuePreset,
  dueOnForPreset,
  toDueOn,
  upcomingLoanReminderAt,
} from '@/features/loans/services/loan-schedule';
import type { LoanPerson } from '@/features/loans/types/loan.types';
import { useCreateReminderMutation } from '@/features/reminders/hooks/use-reminder-mutations';
import { useReminderPreferencesQuery } from '@/features/reminders/hooks/use-reminder-query';
import { defaultReminderTime } from '@/features/reminders/services/reminder-presets';
import { shareInviteMessage } from '@/features/sharing/services/invite-sharing';
import { useMountTime } from '@/shared/hooks/use-mount-time';
import { getDeviceTimezone } from '@/shared/lib/device-timezone';

export type DueChoice = DuePreset | 'custom' | 'none';

export const CUSTOM_CONTACT_KEY = 'custom';

export function contactKey(person: LoanPerson): string {
  return person.userId ?? `name:${person.name}`;
}

type LendFormOptions = {
  nodeId: string;
  nodeTitle: string;
  onDone: () => void;
};

export function useLendForm({ nodeId, nodeTitle, onDone }: LendFormOptions) {
  const now = useMountTime();
  const contactsQuery = useQuery(loanContactsQueryOptions());
  const preferencesQuery = useReminderPreferencesQuery();
  const createLoan = useCreateLoanMutation();
  const createReminder = useCreateReminderMutation(nodeId);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [dueChoice, setDueChoice] = useState<DueChoice>('week');
  const [customDate, setCustomDate] = useState<Date | null>(null);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [remindEnabled, setRemindEnabled] = useState(true);
  const [notifyEnabled, setNotifyEnabled] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const contacts = contactsQuery.data ?? [];
  const reminderTime = preferencesQuery.data?.reminderTime ?? defaultReminderTime;
  const selectedContact = contacts.find((person) => contactKey(person) === selectedKey);
  const borrower = resolveBorrower(selectedKey, selectedContact, customName);
  const dueOn = resolveDueOn(dueChoice, customDate, now);
  const reminderAt = upcomingLoanReminderAt(dueOn, reminderTime, now);
  const pending = createLoan.isPending || finishing;

  function selectDue(choice: DueChoice): void {
    setDueChoice(choice);
    setDatePickerVisible(false);
  }

  function confirmCustomDate(date: Date): void {
    setCustomDate(date);
    setDueChoice('custom');
    setDatePickerVisible(false);
  }

  async function finish(): Promise<void> {
    if (!borrower) {
      return;
    }

    setFinishing(true);

    if (reminderAt && remindEnabled) {
      await createReminder
        .mutateAsync({
          scheduledAt: reminderAt.toISOString(),
          timezone: getDeviceTimezone(),
          kind: 'return',
          recurrence: 'never',
        })
        .catch(() => undefined);
    }

    if (notifyEnabled) {
      await shareInviteMessage(lendMessage(borrower.name, nodeTitle, dueOn));
    }

    onDone();
  }

  function submit(): void {
    if (!borrower || pending) {
      return;
    }

    createLoan.mutate(
      {
        nodeId,
        input: {
          ...(borrower.userId ? { borrowerUserId: borrower.userId } : {}),
          borrowerName: borrower.name,
          dueOn,
        },
      },
      { onSuccess: () => void finish() },
    );
  }

  return {
    borrowerName: borrower?.name,
    canSubmit: borrower !== null && !pending,
    confirmCustomDate,
    contacts,
    customDate,
    customName,
    datePickerVisible,
    dueChoice,
    error: createLoan.error,
    notifyEnabled,
    now,
    pending,
    remindEnabled,
    reminderAt,
    selectDue,
    selectedKey,
    setCustomName,
    setDatePickerVisible,
    setNotifyEnabled,
    setRemindEnabled,
    setSelectedKey,
    submit,
  };
}

export type LendFormState = ReturnType<typeof useLendForm>;

type Borrower = { userId: string | null; name: string };

function resolveBorrower(
  selectedKey: string | null,
  contact: LoanPerson | undefined,
  customName: string,
): Borrower | null {
  if (selectedKey === CUSTOM_CONTACT_KEY) {
    const name = customName.trim();
    return name.length > 0 ? { userId: null, name } : null;
  }

  return contact ? { userId: contact.userId, name: contact.name } : null;
}

function resolveDueOn(choice: DueChoice, customDate: Date | null, now: Date): string | null {
  if (choice === 'none') {
    return null;
  }
  if (choice === 'custom') {
    return customDate ? toDueOn(customDate) : null;
  }
  return dueOnForPreset(choice, now);
}
