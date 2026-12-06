import MessageCircle from 'lucide-react-native/icons/message-circle';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import type { Edge } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { itemIconOf } from '@/features/nodes/services/item-icon';
import { LocationShareTarget } from '@/features/sharing/components/location-share-target';
import { useLocationShare } from '@/features/sharing/hooks/use-location-share';
import { SheetPlaceholder } from '@/shared/components/feedback/sheet-placeholder';
import { initialsFor } from '@/shared/components/ui/avatar-utils';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { Screen } from '@/shared/components/ui/screen';
import { SheetHeader } from '@/shared/components/ui/sheet-header';
import { Switch } from '@/shared/components/ui/switch';

const WhatsAppIcon = withUniwind(MessageCircle);

const ITEM_ICON_SIZE = 76;
const PIN_ICON_SIZE = 16;

type LocationShareSheetProps = {
  nodeId: string;
  edges: Edge[];
  onClose: () => void;
};

export function LocationShareSheet({ nodeId, edges, onClose }: LocationShareSheetProps) {
  const { t } = useTranslation(['requests', 'common']);
  const share = useLocationShare(nodeId);
  const { node } = share;

  return (
    <Screen edges={edges}>
      <SheetHeader
        actionLabel={t('common:close')}
        title={t('requests:share.title')}
        onAction={onClose}
      />

      {node ? (
        <ScrollView
          contentContainerClassName="gap-5 pb-4 pt-1"
          showsVerticalScrollIndicator={false}>
          <Card>
            <View className="h-24 items-center justify-center bg-accent">
              <GlyphTile name={itemIconOf(node)} size={ITEM_ICON_SIZE} />
            </View>
            <View className="gap-1 px-4 pb-3.5 pt-3">
              <Text className="font-sans-extrabold text-body text-foreground" numberOfLines={2}>
                {node.title}
              </Text>
              <View className="flex-row items-center gap-1">
                <GlyphTile name="localizacao" size={PIN_ICON_SIZE} />
                <Text
                  className="min-w-0 flex-1 font-sans-semibold text-sm text-accent-foreground"
                  numberOfLines={2}>
                  {share.place || t('requests:share.noPlace')}
                </Text>
              </View>
              <Text className="mt-1.5 font-sans text-xs text-muted-foreground-3">
                {t('requests:share.sentByCubbi')}
              </Text>
            </View>
          </Card>

          {share.photoUrl ? (
            <View className="flex-row items-center gap-3">
              <Text className="min-w-0 flex-1 font-sans-semibold text-subhead text-foreground">
                {t('requests:share.includePhoto')}
              </Text>
              <Switch value={share.includePhoto} onValueChange={share.setIncludePhoto} />
            </View>
          ) : null}

          <View className="flex-row flex-wrap gap-y-4">
            {share.shares.map((target) => (
              <LocationShareTarget
                highlighted
                disabled={share.sentShareIds.includes(target.id)}
                icon={
                  share.sentShareIds.includes(target.id) ? (
                    <AppIcon colorClassName="accent-primary-foreground" name="check" size={22} />
                  ) : (
                    <Text className="font-sans-extrabold text-sm text-primary-foreground">
                      {initialsFor(target.title)}
                    </Text>
                  )
                }
                key={target.id}
                label={target.title}
                pending={share.pendingShareId === target.id}
                onPress={() => share.sendToShare(target)}
              />
            ))}
            <LocationShareTarget
              icon={<WhatsAppIcon colorClassName="accent-foreground" size={24} strokeWidth={2} />}
              label={t('requests:share.whatsapp')}
              onPress={share.shareOnWhatsApp}
            />
            <LocationShareTarget
              icon={<AppIcon colorClassName="accent-foreground" name="copy" size={22} />}
              label={share.copied ? t('requests:share.copied') : t('requests:share.copy')}
              onPress={share.copyMessage}
            />
            <LocationShareTarget
              icon={<AppIcon colorClassName="accent-foreground" name="more" size={22} />}
              label={t('requests:share.more')}
              onPress={share.shareWithSystem}
            />
          </View>
        </ScrollView>
      ) : (
        <SheetPlaceholder />
      )}
    </Screen>
  );
}
