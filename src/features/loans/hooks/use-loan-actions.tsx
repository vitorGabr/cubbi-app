import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import {
  useDeleteLoanMutation,
  useReturnLoanMutation,
} from '@/features/loans/hooks/use-loan-mutations';
import { remindMessage } from '@/features/loans/services/loan-display';
import type { Loan } from '@/features/loans/types/loan.types';
import { shareInviteMessage } from '@/features/sharing/services/invite-sharing';
import { ActionSheet, type ActionSheetItem } from '@/shared/components/ui/action-sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

function remindBorrower(loan: Loan): void {
  void shareInviteMessage(remindMessage(loan));
}

export function useLoanActions() {
  const { t } = useTranslation(['loans', 'common']);
  const [selected, setSelected] = useState<Loan | null>(null);
  const returnMutation = useReturnLoanMutation();
  const deleteMutation = useDeleteLoanMutation();

  function close(): void {
    setSelected(null);
  }

  function showError(error: unknown): void {
    Alert.alert(t('loans:actions.failedTitle'), getApiErrorMessage(error));
  }

  function markReturned(loan: Loan): void {
    returnMutation.mutate(loan.id, { onSuccess: close, onError: showError });
  }

  function confirmUndo(loan: Loan): void {
    Alert.alert(
      t('loans:actions.undoTitle'),
      t('loans:actions.undoBody', { title: loan.node.title }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('loans:actions.undo'),
          style: 'destructive',
          onPress: () => deleteMutation.mutate(loan.id, { onSuccess: close, onError: showError }),
        },
      ],
    );
  }

  function buildItems(loan: Loan): ActionSheetItem[] {
    const openItem: ActionSheetItem = {
      key: 'open',
      label: t('loans:actions.openItem'),
      description: t('loans:actions.openItemHint'),
      icon: 'box',
      symbol: 'shippingbox',
      onPress: () => {
        close();
        router.push(`/nodes/${loan.node.id}`);
      },
    };
    const undo: ActionSheetItem = {
      key: 'undo',
      label: t('loans:actions.undo'),
      description: t('loans:actions.undoHint'),
      icon: 'delete',
      symbol: 'trash',
      destructive: true,
      pending: deleteMutation.isPending,
      onPress: () => confirmUndo(loan),
    };

    if (loan.status === 'returned') {
      return [openItem, undo];
    }

    return [
      {
        key: 'return',
        label: t('loans:actions.markReturned'),
        description: t('loans:actions.markReturnedHint'),
        icon: 'check',
        symbol: 'checkmark.circle',
        pending: returnMutation.isPending,
        onPress: () => markReturned(loan),
      },
      openItem,
      undo,
    ];
  }

  const items = selected ? buildItems(selected) : [];

  return {
    open: setSelected,
    markReturned,
    remind: remindBorrower,
    returningId: returnMutation.isPending ? returnMutation.variables : undefined,
    sheet: (
      <ActionSheet
        items={items}
        subtitle={selected?.borrower.name}
        title={selected?.node.title}
        visible={selected !== null}
        onClose={close}
      />
    ),
  };
}

export type LoanActions = ReturnType<typeof useLoanActions>;
