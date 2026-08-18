import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors, shadows } from '@/shared/design/theme';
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
 *
 * Usa o `Modal` do react-native de propósito: um portal montado acima do
 * navigator (como o do @gorhom/bottom-sheet) fica atrás da tela nativa do
 * stack, e o sheet nunca chega a aparecer.
 */
export function ActionSheet({ visible, title, subtitle, items, onClose }: ActionSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [slide] = useState(() => new Animated.Value(0));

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
      navigationBarTranslucent
      visible={visible}
      onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/45">
        <Pressable
          accessibilityLabel="Fechar opções"
          accessibilityRole="button"
          className="flex-1"
          onPress={onClose}
        />

        <AnimatedView
          accessibilityRole="menu"
          className="rounded-t-sheet bg-card px-5 pt-2.5"
          style={{
            boxShadow: shadows.float,
            maxHeight: windowHeight * 0.82,
            transform: [
              { translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
            ],
          }}>
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-border-strong" />

          {title ? (
            <View className="border-b border-border-soft pb-3.5">
              <Text className="font-sans-extrabold text-[18px] text-foreground" numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text
                  className="mt-1 font-sans text-[13px] leading-5 text-muted-foreground-2"
                  numberOfLines={2}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            bounces={false}
            contentContainerClassName={cn('gap-1', title ? 'pt-2' : 'pt-0')}
            contentContainerStyle={{ paddingBottom: insets.bottom + 12 }}
            showsVerticalScrollIndicator={false}>
            {items.map((item) => (
              <Pressable
                accessibilityLabel={item.label}
                accessibilityRole="menuitem"
                accessibilityState={{ busy: item.pending, disabled: item.disabled }}
                className={cn(
                  'min-h-16 flex-row items-center gap-3.5 rounded-lg px-2.5 py-2 active:bg-background',
                  item.destructive && 'mt-1 border-t border-destructive-border',
                  (item.disabled || item.pending) && 'opacity-50',
                )}
                disabled={item.disabled || item.pending}
                key={item.key}
                onPress={item.onPress}>
                <View
                  className={cn(
                    'h-11 w-11 items-center justify-center rounded-md',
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
                      size={21}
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
                  {item.description ? (
                    <Text
                      className="mt-0.5 font-sans text-xs leading-5 text-muted-foreground-2"
                      numberOfLines={2}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </AnimatedView>
      </View>
    </Modal>
  );
}
