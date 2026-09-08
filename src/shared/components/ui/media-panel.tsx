import type { PropsWithChildren } from 'react';
import { Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type MediaPanelProps = PropsWithChildren<{
  onClose: () => void;
}>;

export function MediaPanel({ onClose, children }: MediaPanelProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-foreground/20" accessibilityViewIsModal>
        <Pressable
          accessibilityLabel="Fechar painel de fotos"
          accessibilityRole="button"
          className="absolute inset-0"
          onPress={onClose}
        />
        <View
          className="mx-3 overflow-hidden rounded-[40px] bg-foreground"
          style={{
            height: Math.min(height * 0.6, height - insets.top - insets.bottom - 24),
            marginBottom: Math.max(insets.bottom, 12),
          }}>
          {children}
        </View>
      </View>
    </Modal>
  );
}
