import { View } from 'react-native';

import { ShareAvatarStack } from '@/features/sharing/components/share-avatar-stack';
import { shareIconOf } from '@/features/sharing/services/share-display';
import type { ShareParticipant } from '@/features/sharing/services/share-participants';
import type { Share } from '@/features/sharing/types/share.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { ListRow } from '@/shared/components/ui/list-row';

type ShareCardProps = {
  share: Pick<Share, 'kind' | 'metadata' | 'title'>;
  subtitle: string;
  people: readonly ShareParticipant[];
  onPress: () => void;
};

export function ShareCard({ share, subtitle, people, onPress }: ShareCardProps) {
  return (
    <ListRow
      icon3d={shareIconOf(share)}
      subtitle={subtitle}
      title={share.title}
      trailing={
        <View className="flex-row items-center gap-2">
          <ShareAvatarStack people={people} />
          <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
        </View>
      }
      onPress={onPress}
    />
  );
}
