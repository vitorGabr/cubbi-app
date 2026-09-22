import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { EnvironmentPreview, NODE_PREVIEW_SIZE } from '@/features/nodes/components/node-preview';
import {
  environmentIconOf,
  environmentTintOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { ContextMenu } from '@/shared/components/ui/context-menu';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';

type EnvironmentCardProps = {
  node: NodeListItem;
  menu?: NodeMenu;
};

export function EnvironmentCard({ node, menu }: EnvironmentCardProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <ContextMenu
      href={`/environments/${node.id}`}
      menu={menu}
      preview={<EnvironmentPreview node={node} />}
      previewSize={NODE_PREVIEW_SIZE}>
      <Pressable
        accessibilityLabel={t('nodes:environments.open', { title: node.title })}
        accessibilityRole="button"
        className={cn(
          'flex-1 gap-2 rounded-xl px-3.5 py-3 active:opacity-80',
          tintBackgroundClass[environmentTintOf(node)],
        )}>
        <View className="flex-row items-start justify-between">
          <Icon3D name={environmentIconOf(node)} size={56} />
          <View className="pt-5">
            <AppIcon
              colorClassName="accent-brand"
              name="chevron-right"
              size={14}
              strokeWidth={2.4}
            />
          </View>
        </View>
        <View>
          <Text className="font-sans-bold text-base leading-5 text-foreground" numberOfLines={1}>
            {node.title}
          </Text>
          <Text className="mt-0.5 font-sans text-sm text-muted-foreground">
            {itemCountLabel(node.childrenCount)}
          </Text>
        </View>
      </Pressable>
    </ContextMenu>
  );
}
