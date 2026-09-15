import { useState } from 'react';
import { Alert } from 'react-native';
import * as v from 'valibot';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { useUpdateUserMutation } from '@/features/auth/hooks/use-update-user-mutation';
import { updateUserSchema } from '@/features/auth/schemas/auth.schema';
import { registeredPushDevice } from '@/features/reminders/services/registered-push-device';
import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { useSubscriptionQuery } from '@/features/subscriptions/hooks/use-subscription-query';
import {
  formatUsageLimit,
  isUnlimited,
} from '@/features/subscriptions/services/subscription-summary';
import { useMeQuery } from '@/features/users/hooks/use-me-query';
import { formatMemberSince } from '@/shared/lib/date';

export function useProfile() {
  const { session } = useAuthSession();
  const meQuery = useMeQuery();
  const subscriptionQuery = useSubscriptionQuery();
  const planAccess = usePlanAccess();
  const updateMutation = useUpdateUserMutation();
  const confirmSignOut = useSignOut(async () => {
    if (session) await registeredPushDevice.remove(session.user.id);
  });

  const savedName = session?.user.name || meQuery.data?.name || '';
  const [name, setName] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [serverError, setServerError] = useState<string>();
  const currentName = name ?? savedName;
  const hasChanges = currentName.trim() !== savedName.trim();
  const email = meQuery.data?.email ?? session?.user.email ?? '';
  const subscription = subscriptionQuery.data;
  const isPro = planAccess.isPremium;

  async function save(): Promise<void> {
    setNameError(undefined);
    setServerError(undefined);
    const parsed = v.safeParse(updateUserSchema, { name: currentName });
    if (!parsed.success) {
      setNameError(parsed.issues[0]?.message ?? 'Informe seu nome.');
      return;
    }
    try {
      await updateMutation.mutateAsync(parsed.output);
      setName(null);
      Alert.alert('Perfil atualizado', 'Seu nome foi salvo.');
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Não foi possível salvar.');
    }
  }

  const planLine = subscription
    ? isPro
      ? `${subscription.usage.nodes} itens`
      : isUnlimited(subscription.limits.nodes)
        ? `${subscription.usage.nodes} itens`
        : `${subscription.usage.nodes} de ${formatUsageLimit(subscription.limits.nodes)} itens`
    : '';
  const memberSince = meQuery.data ? formatMemberSince(meQuery.data.createdAt) : '';

  return {
    confirmSignOut,
    currentName,
    email,
    hasChanges,
    isPro,
    memberSince,
    meQuery,
    nameError,
    planLine,
    save,
    serverError,
    setName,
    subscription,
    updateMutation,
  };
}

export type ProfileState = ReturnType<typeof useProfile>;
