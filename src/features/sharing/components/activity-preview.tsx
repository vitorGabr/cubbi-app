import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ActivityFeed } from '@/features/sharing/components/activity-feed';
import { shareActivityQueryOptions } from '@/features/sharing/hooks/share-request.query-options';
import { SectionTitle } from '@/shared/components/ui/section-title';

type ActivityPreviewProps = {
  shareId: string;
};

export function ActivityPreview({ shareId }: ActivityPreviewProps) {
  const { t } = useTranslation('requests');
  const activityQuery = useQuery(shareActivityQueryOptions(shareId));
  const activities = activityQuery.data;

  if (!activities || activities.length === 0) {
    return null;
  }

  return (
    <View className="gap-2.5">
      <SectionTitle
        actionLabel={t('activity.seeAll')}
        title={t('activity.title')}
        onAction={() => router.push(`/shares/${shareId}/activity`)}
      />
      <ActivityFeed activities={activities} />
    </View>
  );
}
