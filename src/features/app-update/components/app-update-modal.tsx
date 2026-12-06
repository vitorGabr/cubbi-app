import { Modal, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { PlatformUpdate } from '@/features/app-update/schemas/app-update.schema';
import { Button } from '@/shared/components/ui/button';
import { GlyphTile } from '@/shared/components/ui/glyph';

type AppUpdateModalProps = {
  update: PlatformUpdate | null;
  onUpdate: () => void;
  onDismiss: () => void;
};

export function AppUpdateModal({ update, onUpdate, onDismiss }: AppUpdateModalProps) {
  const { t } = useTranslation(['settings', 'common']);
  const isRequired = update?.required ?? false;

  return (
    <Modal
      animationType="fade"
      statusBarTranslucent
      transparent
      visible={update !== null}
      onRequestClose={isRequired ? undefined : onDismiss}>
      <View className="flex-1 items-center justify-center bg-backdrop px-6">
        <Pressable
          accessibilityLabel={t('common:close')}
          className="absolute inset-0"
          disabled={isRequired}
          onPress={onDismiss}
        />
        <View className="w-full max-w-sm items-center gap-2 rounded-3xl bg-card px-6 pb-6 pt-7">
          <GlyphTile name="confirmacao" size={96} />
          <Text className="mt-2 text-center font-sans-extrabold text-2xl tracking-tight text-foreground">
            {update?.title}
          </Text>
          <Text className="text-center font-sans text-subhead leading-5.5 text-muted-foreground">
            {update?.message}
          </Text>
          <Text className="font-sans-semibold text-footnote text-muted-foreground-3">
            {t('settings:appUpdate.version', { version: update?.latestVersion ?? '' })}
          </Text>
          <View className="mt-5 w-full gap-1.5">
            <Button label={t('settings:appUpdate.updateNow')} onPress={onUpdate} />
            {!isRequired ? (
              <Button label={t('settings:appUpdate.notNow')} variant="ghost" onPress={onDismiss} />
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
