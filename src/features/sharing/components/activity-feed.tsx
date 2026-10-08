import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { ActivityRow } from '@/features/sharing/components/activity-row';
import type { ShareActivity } from '@/features/sharing/types/share-request.types';
import { ListDivider, ListGroup } from '@/shared/components/ui/list-row';

type ActivityFeedProps = {
  activities: readonly ShareActivity[];
};

export function ActivityFeed({ activities }: ActivityFeedProps) {
  const { t } = useTranslation('requests');

  if (activities.length === 0) {
    return (
      <View className="items-center py-6">
        <Text className="text-center font-sans text-subhead text-muted-foreground">
          {t('activity.empty')}
        </Text>
      </View>
    );
  }

  return (
    <ListGroup>
      {activities.map((activity, index) => (
        <Fragment key={`${activity.at}-${activity.node.id}-${activity.kind}`}>
          {index > 0 ? <ListDivider /> : null}
          <ActivityRow activity={activity} />
        </Fragment>
      ))}
    </ListGroup>
  );
}
