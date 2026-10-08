import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import type { ShareRoom } from '@/features/sharing/types/share.types';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { environmentIconFor } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { Radio } from '@/shared/components/ui/radio';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { Text } from '@/shared/components/ui/text';

const ROOM_ICON_SIZE = 36;

type InviteRoomPickerProps = {
  rooms: ShareRoom[];
  selectedIds: string[];
  onToggle: (nodeId: string) => void;
};

export function InviteRoomPicker({ rooms, selectedIds, onToggle }: InviteRoomPickerProps) {
  const { t } = useTranslation('invites');

  return (
    <View className="gap-1.5">
      <SectionTitle title={t('invite.rooms.title')} variant="overline" />
      <View>
        {rooms.map((room) => {
          const selected = selectedIds.includes(room.nodeId);

          return (
            <Pressable
              accessibilityLabel={room.title}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              className="flex-row items-center gap-3 py-1 active:opacity-70"
              key={room.nodeId}
              onPress={() => onToggle(room.nodeId)}>
              <Icon3D name={environmentIconFor(room.metadata.icon)} size={ROOM_ICON_SIZE} />
              <Text className="min-w-0 flex-1" numberOfLines={1} variant="body-strong">
                {room.title}
              </Text>
              <Radio selected={selected} />
            </Pressable>
          );
        })}
      </View>
      {selectedIds.length === 0 ? <Text variant="caption">{t('invite.rooms.empty')}</Text> : null}
    </View>
  );
}
