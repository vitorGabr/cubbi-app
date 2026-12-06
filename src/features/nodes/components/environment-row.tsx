import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { EnvironmentPreview, NODE_PREVIEW_SIZE } from '@/features/nodes/components/node-preview';
import { environmentIconOf, itemCountLabel } from '@/features/nodes/services/environment';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { ContextMenu } from '@/shared/components/ui/context-menu';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { cn } from '@/shared/lib/cn';

type EnvironmentRowProps = {
  node: NodeListItem;

  trailing?: ReactNode;
  selected?: boolean;
  onPress?: () => void;
  menu?: NodeMenu;
};

export function EnvironmentRow({
  node,
  trailing,
  selected = false,
  onPress,
  menu,
}: EnvironmentRowProps) {
  const row = (
    <Pressable
      accessibilityLabel={node.title}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn(
        'flex-row items-center gap-3 rounded-lg border-[1.5px] px-3 py-1.5 active:bg-secondary',
        selected ? 'border-primary bg-accent' : 'border-transparent',
      )}
      onPress={onPress}>
      <GlyphTile name={environmentIconOf(node)} size={44} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
          {node.title}
        </Text>
        <Text className="font-sans text-footnote text-muted-foreground">
          {itemCountLabel(node.childrenCount)}
        </Text>
      </View>
      {trailing ?? (
        <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
      )}
    </Pressable>
  );

  if (onPress) {
    return row;
  }

  return (
    <ContextMenu
      href={`/environments/${node.id}`}
      menu={menu}
      preview={<EnvironmentPreview node={node} />}
      previewSize={NODE_PREVIEW_SIZE}>
      {row}
    </ContextMenu>
  );
}
