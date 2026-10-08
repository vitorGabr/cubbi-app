import { Text, View } from 'react-native';

import { activityPerson, activityText } from '@/features/sharing/services/activity-text';
import { formatActivityAge } from '@/features/sharing/services/relative-time';
import type { ShareActivity } from '@/features/sharing/types/share-request.types';
import { Avatar } from '@/shared/components/ui/avatar';

type ActivityRowProps = {
  activity: ShareActivity;
};

export function ActivityRow({ activity }: ActivityRowProps) {
  const person = activityPerson(activity);
  const { before, subject, after } = activityText(activity);

  return (
    <View className="min-h-14 flex-row items-center gap-3 px-3.5 py-2.5">
      <Avatar imageUri={person.imageUri} name={person.name} size="sm" />
      <Text className="min-w-0 flex-1 font-sans text-sm leading-5 text-foreground-muted">
        {before}
        <Text className="font-sans-bold text-foreground">{subject}</Text>
        {after}
      </Text>
      <Text className="font-sans text-xs text-muted-foreground-3">
        {formatActivityAge(activity.at)}
      </Text>
    </View>
  );
}
