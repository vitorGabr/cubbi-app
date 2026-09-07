import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  type BottomSheetModalProps,
  BottomSheetScrollView,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import { type PropsWithChildren, type ReactNode, type Ref, useCallback, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

export type SheetHandle = BottomSheetModal;

type SheetProps = PropsWithChildren<{
  ref?: Ref<SheetHandle>;
  title?: string;
  actionLabel?: string;
  onAction?: () => void;
  footer?: ReactNode;
  scrollable?: boolean;
  snapPoints?: BottomSheetModalProps['snapPoints'];
  onDismiss?: () => void;
  contentClassName?: string;
}>;

const HANDLE_STYLE = { width: 40, height: 5, backgroundColor: colors.borderStrong } as const;
const BACKGROUND_STYLE = { backgroundColor: colors.card, borderRadius: 28 } as const;

function Backdrop(props: BottomSheetBackdropProps) {
  return (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      opacity={0.55}
      pressBehavior="close"
      style={[props.style, { backgroundColor: colors.foreground }]}
    />
  );
}

export function Sheet({
  ref,
  title,
  actionLabel = 'Cancelar',
  onAction,
  footer,
  scrollable = false,
  snapPoints,
  onDismiss,
  contentClassName,
  children,
}: SheetProps) {
  const insets = useSafeAreaInsets();
  const innerRef = useRef<BottomSheetModal>(null);

  const assignRef = useCallback(
    (instance: BottomSheetModal | null) => {
      innerRef.current = instance;
      if (typeof ref === 'function') {
        ref(instance);
      } else if (ref) {
        ref.current = instance;
      }
    },
    [ref],
  );

  const handleAction = onAction ?? (() => innerRef.current?.dismiss());
  const paddingBottom = Math.max(insets.bottom, 16);

  const header = title ? (
    <View className="flex-row items-center justify-between px-5 pb-3 pt-1">
      <Text className="font-sans-extrabold text-[20px] text-foreground">{title}</Text>
      {actionLabel ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={handleAction}>
          <Text className="font-sans-semibold text-[15px] text-primary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  ) : null;

  const body = scrollable ? (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom: footer ? 8 : paddingBottom }}
      keyboardShouldPersistTaps="handled">
      <View className={cn('px-5', contentClassName)}>{children}</View>
    </BottomSheetScrollView>
  ) : (
    <BottomSheetView style={{ paddingBottom: footer ? 8 : paddingBottom }}>
      <View className={cn('px-5', contentClassName)}>{children}</View>
    </BottomSheetView>
  );

  return (
    <BottomSheetModal
      android_keyboardInputMode="adjustResize"
      backdropComponent={Backdrop}
      backgroundStyle={BACKGROUND_STYLE}
      enableDynamicSizing={snapPoints === undefined}
      handleIndicatorStyle={HANDLE_STYLE}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      ref={assignRef}
      snapPoints={snapPoints}
      onDismiss={onDismiss}>
      {scrollable ? (
        <View style={{ flex: 1 }}>
          {header}
          {body}
          {footer ? (
            <View className="px-5 pt-2" style={{ paddingBottom }}>
              {footer}
            </View>
          ) : null}
        </View>
      ) : (
        <BottomSheetView style={{ paddingBottom: footer ? paddingBottom : 0 }}>
          {header}
          <View
            className={cn('px-5', contentClassName)}
            style={{ paddingBottom: footer ? 8 : paddingBottom }}>
            {children}
          </View>
          {footer ? <View className="px-5 pt-2">{footer}</View> : null}
        </BottomSheetView>
      )}
    </BottomSheetModal>
  );
}

export function useSheet() {
  const ref = useRef<SheetHandle>(null);
  const presented = useRef(false);
  const present = useCallback(() => {
    if (ref.current) {
      presented.current = true;
      ref.current.present();
    }
  }, []);
  const dismiss = useCallback(() => {
    if (!presented.current) return;
    presented.current = false;
    ref.current?.dismiss();
  }, []);
  const onDismiss = useCallback(() => {
    presented.current = false;
  }, []);
  return { ref, present, dismiss, onDismiss };
}
