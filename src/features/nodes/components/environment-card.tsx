import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { EnvironmentPreview, NODE_PREVIEW_SIZE } from '@/features/nodes/components/node-preview';
import {
  environmentArtOf,
  environmentIconOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { EnvironmentArt } from '@/shared/components/ui/art';
import { ContextMenu } from '@/shared/components/ui/context-menu';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { Spinner } from '@/shared/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

export const ENVIRONMENT_CARD_WIDTH = 132;
const ART_WIDTH = 110;
const ART_HEIGHT = 62;

type EnvironmentCardProps = {
  node: NodeListItem;
  menu?: NodeMenu;
  deleting?: boolean;
};

export function EnvironmentCard({ node, menu, deleting = false }: EnvironmentCardProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const art = environmentArtOf(node);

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
        className={cn('gap-2 active:opacity-80', deleting && 'opacity-40')}
        disabled={deleting}
        style={{ width: ENVIRONMENT_CARD_WIDTH }}>
        <View className="h-21 items-center justify-center overflow-hidden rounded-xl border border-border bg-card">
          {art ? (
            <EnvironmentArt height={ART_HEIGHT} name={art} width={ART_WIDTH} />
          ) : (
            <GlyphTile name={environmentIconOf(node)} round size={48} />
          )}
          {deleting ? (
            <View className="absolute inset-0 items-center justify-center">
              <Spinner size="sm" />
            </View>
          ) : null}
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
