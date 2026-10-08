import MessageCircle from 'lucide-react-native/icons/message-circle';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { withUniwind } from 'uniwind';

import { itemIconOf } from '@/features/nodes/services/item-icon';
import { LocationShareTarget } from '@/features/sharing/components/location-share-target';
import { useLocationShare } from '@/features/sharing/hooks/use-location-share';
import { initialsFor } from '@/shared/components/ui/avatar-utils';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Screen } from '@/shared/components/ui/screen';
import { Spinner } from '@/shared/components/ui/spinner';
import { Switch } from '@/shared/components/ui/switch';

const WhatsAppIcon = withUniwind(MessageCircle);

const ITEM_ICON_SIZE = 76;
const PIN_ICON_SIZE = 16;

type LocationShareSheetProps = {
  nodeId: string;
  edges: ('top' | 'bottom' | 'left' | 'right')[];
  onClose: () => void;
};

export function LocationShareSheet({ nodeId, edges, onClose }: LocationShareSheetProps) {
  const { t } = useTranslation(['requests', 'common']);
  const share = useLocationShare(nodeId);
  const { node } = share;

  return (
    <Screen edges={edges}>
      <View className="flex-row items-center justify-between pb-3 pt-5">
        <Text className="min-w-0 flex-1 font-sans-extrabold text-xl text-foreground">
          {t('requests:share.title')}
        </Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onClose}>
          <Text className="font-sans-semibold text-subhead text-primary">{t('common:close')}</Text>
        </Pressable>
      </View>

      {node ? (
        <ScrollView
          contentContainerClassName="gap-5 pb-4 pt-1"
          showsVerticalScrollIndicator={false}>
          <Card>
            <View className="h-24 items-center justify-center bg-accent">
              <Icon3D name={itemIconOf(node)} size={ITEM_ICON_SIZE} />
            </View>
            <View className="gap-1 px-4 pb-3.5 pt-3">
              <Text className="font-sans-extrabold text-body text-foreground" numberOfLines={2}>
                {node.title}
              </Text>
              <View className="flex-row items-center gap-1">
                <Icon3D name="localizacao" size={PIN_ICON_SIZE} />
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
        <View className="flex-1 items-center justify-center">
          <Spinner />
        </View>
      )}
    </Screen>
  );
}
