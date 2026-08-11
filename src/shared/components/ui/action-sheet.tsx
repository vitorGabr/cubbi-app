import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

/** O uniwind só entende `className` em componentes do react-native. */
const AnimatedView = withUniwind(Animated.View);

export type ActionSheetItem = {
  key: string;
  label: string;
  description?: string;
  icon: AppIconName;
  /** Pinta em vermelho e afasta a ação das demais. */
  destructive?: boolean;
  pending?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

type ActionSheetProps = {
  visible: boolean;
  title?: string;
  subtitle?: string;
  items: ActionSheetItem[];
  onClose: () => void;
};

/**
 * Menu de ações que sobe do rodapé (padrão de "segurar para ver opções").
 * O `Modal` cuida do fade do fundo; o painel entra deslizando.
 */
export function ActionSheet({ visible, title, subtitle, items, onClose }: ActionSheetProps) {
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      slide.setValue(0);
      return;
    }

    Animated.spring(slide, {
      toValue: 1,
      damping: 20,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [slide, visible]);

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      visible={visible}
      onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <Pressable accessibilityLabel="Fechar opções" className="flex-1" onPress={onClose} />

        <AnimatedView
          className="rounded-t-sheet bg-white px-5 pt-2.5"
          style={{
            paddingBottom: insets.bottom + 12,
            transform: [
              { translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
            ],
          }}>
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-border" />

          {title && (
            <View className="pb-2.5">
              <Text className="font-sans-extrabold text-[17px] text-foreground" numberOfLines={1}>
                {title}
              </Text>
              {subtitle && (
                <Text
                  className="mt-0.5 font-sans text-[13px] text-muted-foreground-2"
                  numberOfLines={1}>
                  {subtitle}
                </Text>
              )}
            </View>
          )}

          {items.map((item) => (
            <Pressable
              accessibilityLabel={item.label}
              accessibilityRole="button"
              accessibilityState={{ busy: item.pending, disabled: item.disabled }}
              className={cn(
                'min-h-14 flex-row items-center gap-3.5 rounded-md px-2 active:bg-muted',
                item.destructive && 'mt-1 border-t border-border-soft',
                item.disabled && 'opacity-50',
              )}
              disabled={item.disabled || item.pending}
              key={item.key}
              onPress={item.onPress}>
              <View
                className={cn(
                  'h-10 w-10 items-center justify-center rounded-sm',
                  item.destructive ? 'bg-destructive-muted' : 'bg-accent',
                )}>
                {item.pending ? (
                  <ActivityIndicator
                    color={item.destructive ? colors.destructive : colors.accentForeground}
                    size="small"
                  />
                ) : (
                  <AppIcon
                    color={item.destructive ? colors.destructive : colors.accentForeground}
                    name={item.icon}
                    size={20}
                  />
                )}
              </View>
              <View className="min-w-0 flex-1">
                <Text
                  className={cn(
                    'font-sans-bold text-[15px]',
                    item.destructive ? 'text-destructive' : 'text-foreground',
                  )}>
                  {item.label}
                </Text>
                {item.description && (
                  <Text
                    className="mt-0.5 font-sans text-xs text-muted-foreground-2"
                    numberOfLines={1}>
                    {item.description}
                  </Text>
                )}
              </View>
            </Pressable>
          ))}
        </AnimatedView>
      </View>
    </Modal>
  );
}
