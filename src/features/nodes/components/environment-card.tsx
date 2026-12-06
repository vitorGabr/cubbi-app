import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { EnvironmentPreview, NODE_PREVIEW_SIZE } from '@/features/nodes/components/node-preview';
import {
  environmentIconOf,
  environmentRoomArtOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { ContextMenu } from '@/shared/components/ui/context-menu';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { RoomArt } from '@/shared/components/ui/room-art';
import { Spinner } from '@/shared/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

type EnvironmentCardProps = {
  node: NodeListItem;
  menu?: NodeMenu;
  deleting?: boolean;
};

const ART_WIDTH = 110;
const ART_HEIGHT = 62;
const ICON_SIZE = 56;

export function EnvironmentCard({ node, menu, deleting = false }: EnvironmentCardProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const roomArt = environmentRoomArtOf(node);

  return (
    <ContextMenu
      href={`/environments/${node.id}`}
      menu={menu}
      preview={<EnvironmentPreview node={node} />}
      previewSize={NODE_PREVIEW_SIZE}>
      <Pressable
        accessibilityLabel={t('nodes:environments.open', { title: node.title })}
        accessibilityRole="button"
        accessibilityState={{ busy: deleting, disabled: deleting }}
        className={cn('w-33 gap-2 active:opacity-70', deleting && 'opacity-40')}
        disabled={deleting}>
        <View className="h-21 items-center justify-center overflow-hidden rounded-xl border border-border bg-input">
          {deleting ? (
            <Spinner size="sm" />
          ) : roomArt ? (
            <RoomArt height={ART_HEIGHT} name={roomArt} width={ART_WIDTH} />
          ) : (
            <Icon3D name={environmentIconOf(node)} size={ICON_SIZE} />
          )}
        </View>
        <View className="gap-px">
          <Text className="font-sans-semibold text-sm text-foreground" numberOfLines={1}>
            {node.title}
          </Text>
          <Text className="font-sans text-xs text-muted-foreground">
            {itemCountLabel(node.childrenCount)}
          </Text>
        </View>
      </Pressable>
    </ContextMenu>
  );
}
