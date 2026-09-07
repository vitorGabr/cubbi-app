import { Dialog } from 'panelui-native/components/dialog';
import { Text } from 'panelui-native/primitives/text';
import { View } from 'react-native';

import type { PlatformUpdate } from '@/features/app-update/schemas/app-update.schema';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { colors } from '@/shared/design/theme';

type AppUpdateModalProps = {
  update: PlatformUpdate | null;
  onUpdate: () => void;
  onDismiss: () => void;
};

export function AppUpdateModal({ update, onUpdate, onDismiss }: AppUpdateModalProps) {
  const isRequired = update?.required ?? false;

  return (
    <Dialog
      open={update !== null}
      onOpenChange={(open) => {
        if (!open) {
          onDismiss();
        }
      }}>
      <Dialog.Content className="items-center shadow-none" dismissible={!isRequired}>
        <View className="h-16 w-16 items-center justify-center rounded-sm bg-accent">
          <AppIcon color={colors.accentForeground} name="bell" size={28} />
        </View>

        <Dialog.Title className="mt-4 text-center">{update?.title}</Dialog.Title>
        <Dialog.Description className="text-center">{update?.message}</Dialog.Description>
        <Text className="mt-3 text-center" size="sm" weight="semibold" muted>
          Versão {update?.latestVersion}
        </Text>

        <Button className="mt-6 w-full" label="Atualizar agora" onPress={onUpdate} />
        {!isRequired && (
          <Button className="mt-1.5 w-full" label="Agora não" variant="ghost" onPress={onDismiss} />
        )}
      </Dialog.Content>
    </Dialog>
  );
}
