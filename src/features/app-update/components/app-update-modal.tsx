import { Modal, Text, View } from 'react-native';

import type { PlatformUpdate } from '@/features/app-update/schemas/app-update.schema';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { colors } from '@/shared/design/theme';

type AppUpdateModalProps = {
  update: PlatformUpdate | null;
  onUpdate: () => void;
  onDismiss: () => void;
};

/**
 * Aviso de versão nova. Com `required` no payload o modal vira bloqueante:
 * some o "Agora não" e o botão de voltar do Android não fecha.
 */
export function AppUpdateModal({ update, onUpdate, onDismiss }: AppUpdateModalProps) {
  const isRequired = update?.required ?? false;

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      visible={update !== null}
      onRequestClose={isRequired ? noop : onDismiss}>
      <View className="flex-1 items-center justify-center bg-black/50 px-7">
        <View className="w-full items-center rounded-2xl bg-white px-6 pb-6 pt-7">
          <View className="h-16 w-16 items-center justify-center rounded-sm bg-accent">
            <AppIcon color={colors.accentForeground} name="bell" size={28} />
          </View>

          <Text className="mt-4 text-center font-sans-extrabold text-[19px] text-foreground">
            {update?.title}
          </Text>
          <Text className="mt-2 text-center font-sans text-[15px] leading-5 text-muted-foreground-2">
            {update?.message}
          </Text>
          <Text className="mt-3 font-sans-bold text-[13px] text-muted-foreground">
            Versão {update?.latestVersion}
          </Text>

          <Button className="mt-6 w-full" label="Atualizar agora" onPress={onUpdate} />
          {!isRequired && (
            <Button
              className="mt-1.5 w-full"
              label="Agora não"
              variant="ghost"
              onPress={onDismiss}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

function noop(): void {}
