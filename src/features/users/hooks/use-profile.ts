import { useState } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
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
import { formatMemberSince } from '@/shared/lib/date';

export function useProfile() {
  const { t } = useTranslation(['auth', 'settings']);
  const { session } = useAuthSession();
  const subscriptionQuery = useSubscriptionQuery();
  const planAccess = usePlanAccess();
  const updateMutation = useUpdateUserMutation();
  const confirmSignOut = useSignOut(async () => {
    if (session) await registeredPushDevice.remove(session.user.id);
  });

  const user = session?.user;
  const savedName = user?.name ?? '';
  const [name, setName] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>();
  const currentName = name ?? savedName;
  const hasChanges = currentName.trim() !== savedName.trim();
  const email = user?.email ?? '';
  const subscription = subscriptionQuery.data;
  const isPro = planAccess.isPremium;

  function save(): void {
    setNameError(undefined);
    updateMutation.reset();
    const parsed = v.safeParse(updateUserSchema, { name: currentName });
    if (!parsed.success) {
      setNameError(parsed.issues[0]?.message ?? t('auth:validation.nameRequired'));
      return;
    }
    updateMutation.mutate(parsed.output, {
      onSuccess: () => {
        setName(null);
        Alert.alert(t('settings:profile.updatedTitle'), t('settings:profile.updatedBody'));
      },
    });
  }

  const planLine = subscription
    ? isPro || isUnlimited(subscription.limits.nodes)
      ? t('settings:profile.itemsCount', { count: subscription.usage.nodes })
      : t('settings:profile.itemsOfLimit', {
          count: subscription.usage.nodes,
          limit: formatUsageLimit(subscription.limits.nodes),
        })
    : '';
  const memberSince = user ? formatMemberSince(user.createdAt) : '';

  return {
    confirmSignOut,
    currentName,
    email,
    emailVerified: user?.emailVerified ?? false,
    hasChanges,
    image: user?.image,
    isPro,
    memberSince,
    nameError,
    planLine,
    save,
    serverError: updateMutation.error?.message,
    setName,
    updateMutation,
  };
}

export type ProfileState = ReturnType<typeof useProfile>;
