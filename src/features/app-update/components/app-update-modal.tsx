import { Modal, Pressable, Text, View } from 'react-native';

import type { PlatformUpdate } from '@/features/app-update/schemas/app-update.schema';
import { Button } from '@/shared/components/ui/button';
import { Icon3D } from '@/shared/components/ui/icon-3d';

type AppUpdateModalProps = {
  update: PlatformUpdate | null;
  onUpdate: () => void;
  onDismiss: () => void;
};

/** Aviso de nova versão. Quando a atualização é obrigatória não há como fechar. */
export function AppUpdateModal({ update, onUpdate, onDismiss }: AppUpdateModalProps) {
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
          accessibilityLabel="Fechar"
          className="absolute inset-0"
          disabled={isRequired}
          onPress={onDismiss}
        />
        <View className="w-full max-w-sm items-center gap-2 rounded-3xl bg-card px-6 pb-6 pt-7">
          <Icon3D name="confirmacao" size={96} />
          <Text className="mt-2 text-center font-sans-extrabold text-[22px] tracking-[-0.5px] text-foreground">
            {update?.title}
          </Text>
          <Text className="text-center font-sans text-[15px] leading-[22px] text-muted-foreground">
            {update?.message}
          </Text>
          <Text className="font-sans-semibold text-[13px] text-muted-foreground-3">
            Versão {update?.latestVersion}
          </Text>
          <View className="mt-5 w-full gap-1.5">
            <Button label="Atualizar agora" onPress={onUpdate} />
            {!isRequired ? <Button label="Agora não" variant="ghost" onPress={onDismiss} /> : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
