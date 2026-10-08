import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView } from 'react-native';

import {
  useActiveBorrowedLoans,
  useActiveLentLoans,
} from '@/features/loans/components/share-loan-sections';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { ShareEmptyState } from '@/features/sharing/components/share-empty-state';
import { SharedByMeSections } from '@/features/sharing/components/shared-by-me-sections';
import { SharedWithMeSections } from '@/features/sharing/components/shared-with-me-sections';
import {
  myInvitesQueryOptions,
  sharesQueryOptions,
} from '@/features/sharing/hooks/share.query-options';
import { useCreateShare } from '@/features/sharing/hooks/use-create-share';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';
import type { Share, ShareInvitePreview } from '@/features/sharing/types/share.types';

type ShareTab = 'mine' | 'withMe';

export default function ShareScreen() {
  const { t } = useTranslation('sharing');
  const { session } = useAuthSession();
  const sharesQuery = useQuery(sharesQueryOptions());
  const invitesQuery = useQuery(myInvitesQueryOptions());
  const create = useCreateShare();
  const lentLoans = useActiveLentLoans();
  const borrowedLoans = useActiveBorrowedLoans();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([sharesQuery.refetch(), invitesQuery.refetch()]),
  );

  if (isWaitingForNetwork(sharesQuery)) {
    return (
      <Screen background="inset" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <ScreenHeader title={t('title')} variant="plain" />
        <OfflineState />
      </Screen>
    );
  }

  if (isFirstLoad(sharesQuery) || isFirstLoad(invitesQuery)) {
    return (
      <Screen background="inset" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <ScreenHeader title={t('title')} variant="plain" />
        <LoadingState />
      </Screen>
    );
  }

  if (sharesQuery.isError || !sharesQuery.data) {
    return (
      <Screen background="inset" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <ScreenHeader title={t('title')} variant="plain" />
        <ErrorState error={sharesQuery.error} onRetry={() => void sharesQuery.refetch()} />
      </Screen>
    );
  }

  const { owned, joined } = sharesQuery.data;
  const invites = invitesQuery.data ?? [];

  if (
    owned.length === 0 &&
    joined.length === 0 &&
    invites.length === 0 &&
    lentLoans.length === 0 &&
    borrowedLoans.length === 0
  ) {
    return (
      <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <ScrollView
          contentContainerClassName="grow gap-5 px-5 pb-6"
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader title={t('title')} variant="plain" />
          <ShareEmptyState
            viewerName={session?.user.name ?? ''}
            onCreate={create.open}
            onJoin={openInvites}
          />
        </ScrollView>
        {create.sheet}
      </Screen>
    );
  }

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-10"
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl
            colorsClassName="accent-primary"
            refreshing={pullToRefresh.refreshing}
            tintColorClassName="accent-primary"
            onRefresh={pullToRefresh.onRefresh}
          />
        }
        showsVerticalScrollIndicator={false}>
        <ScreenHeader
          action={{ label: t('new'), icon: 'add', onPress: create.open }}
          inline
          title={t('title')}
          variant="plain"
        />
        <ShareLists
          borrowedLoansCount={borrowedLoans.length}
          invites={invites}
          joined={joined}
          lentLoansCount={lentLoans.length}
          owned={owned}
        />
      </ScrollView>
      {create.sheet}
    </Screen>
  );
}

type ShareListsProps = {
  owned: readonly Share[];
  joined: readonly Share[];
  invites: readonly ShareInvitePreview[];
  lentLoansCount: number;
  borrowedLoansCount: number;
};

function ShareLists({
  owned,
  joined,
  invites,
  lentLoansCount,
  borrowedLoansCount,
}: ShareListsProps) {
  const { t } = useTranslation('sharing');
  const mineCount = owned.length + lentLoansCount;
  const withMeCount = joined.length + invites.length + borrowedLoansCount;
  const [tab, setTab] = useState<ShareTab>(mineCount === 0 ? 'withMe' : 'mine');

  return (
    <>
      <SegmentedControl
        options={[
          { value: 'mine', label: `${t('tabs.mine')} · ${mineCount}` },
          { value: 'withMe', label: `${t('tabs.withMe')} · ${withMeCount}` },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'mine' ? (
        <SharedByMeSections owned={owned} />
      ) : (
        <SharedWithMeSections invites={invites} joined={joined} />
      )}
    </>
  );
}

function openInvites(): void {
  router.push('/invites');
}
