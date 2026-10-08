import type { ReactNode } from 'react';
import { View } from 'react-native';

import { ShareAvatarStack } from '@/features/sharing/components/share-avatar-stack';
import { roomIconOf } from '@/features/sharing/services/share-display';
import type { ShareParticipant } from '@/features/sharing/services/share-participants';
import type { ShareRoom } from '@/features/sharing/types/share.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { ListRow } from '@/shared/components/ui/list-row';

type ShareRoomRowProps = {
  room: Pick<ShareRoom, 'title' | 'metadata'>;
  subtitle: string;
  people?: readonly ShareParticipant[];
  trailing?: ReactNode;
  disabled?: boolean;
  onPress?: () => void;
};

export function ShareRoomRow({
  room,
  subtitle,
  people,
  trailing,
  disabled,
  onPress,
}: ShareRoomRowProps) {
  return (
    <ListRow
      disabled={disabled}
      icon3d={roomIconOf(room)}
      subtitle={subtitle}
      title={room.title}
      trailing={trailing ?? (people ? <RoomPeople people={people} /> : undefined)}
      onPress={onPress}
    />
  );
}

function RoomPeople({ people }: { people: readonly ShareParticipant[] }) {
  return (
    <View className="flex-row items-center gap-2">
      <ShareAvatarStack people={people} />
      <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
    </View>
  );
}
