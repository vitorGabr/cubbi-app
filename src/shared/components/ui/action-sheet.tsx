import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetScrollView,
  TouchableOpacity,
} from '@gorhom/bottom-sheet';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, BackHandler, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors, shadows } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

const StyledBottomSheetTouchable = withUniwind(TouchableOpacity);

function ActionSheetBackdrop(props: BottomSheetBackdropProps) {
  return (
    <BottomSheetBackdrop
      {...props}
      accessibilityLabel="Fechar opções"
      accessibilityRole="button"
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      opacity={0.45}
      pressBehavior="close"
    />
  );
}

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
 * Mantém uma API declarativa para as features enquanto o Gorhom gerencia
 * gestos, portal, backdrop e animação de apresentação internamente.
 */
export function ActionSheet({ visible, title, subtitle, items, onClose }: ActionSheetProps) {
  const modalRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  useEffect(() => {
    if (visible) {
      modalRef.current?.present();
      return;
    }

    modalRef.current?.dismiss();
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });

    return () => subscription.remove();
  }, [onClose, visible]);

  return (
    <BottomSheetModal
      ref={modalRef}
      accessibilityLabel={title ? `Opções de ${title}` : 'Opções'}
      accessibilityRole="menu"
      backdropComponent={ActionSheetBackdrop}
      backgroundStyle={{
        backgroundColor: colors.card,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
      enableBlurKeyboardOnGesture
      enableDynamicSizing
      enablePanDownToClose
      handleIndicatorStyle={{
        backgroundColor: colors.borderStrong,
        borderRadius: 2,
        height: 4,
        width: 40,
      }}
      handleStyle={{ paddingBottom: 4, paddingTop: 10 }}
      keyboardBlurBehavior="restore"
      maxDynamicContentSize={windowHeight * 0.82}
      style={{ boxShadow: shadows.float }}
      onDismiss={onClose}>
      <BottomSheetScrollView
        bounces={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 12 }}
        showsVerticalScrollIndicator={false}>
        <View className="px-5 pt-1">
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

          <View className={cn('gap-1', title ? 'pt-2' : 'pt-0')}>
            {items.map((item) => (
              <StyledBottomSheetTouchable
                accessibilityLabel={item.label}
                accessibilityRole="menuitem"
                accessibilityState={{ busy: item.pending, disabled: item.disabled }}
                activeOpacity={0.65}
                className={cn(
                  'min-h-16 flex-row items-center gap-3.5 rounded-lg px-2.5 py-2',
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
              </StyledBottomSheetTouchable>
            ))}
          </View>
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}
