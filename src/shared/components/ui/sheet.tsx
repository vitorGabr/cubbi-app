import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  type BottomSheetModalProps,
  BottomSheetScrollView,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import {
  type PropsWithChildren,
  type ReactNode,
  type Ref,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '@/shared/design/use-colors';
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

function Backdrop(props: BottomSheetBackdropProps) {
  const colors = useColors();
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
  const colors = useColors();
  const innerRef = useRef<BottomSheetModal>(null);

  const handleStyle = useMemo(
    () => ({ width: 40, height: 5, backgroundColor: colors.borderStrong }),
    [colors.borderStrong],
  );
  const backgroundStyle = useMemo(
    () => ({ backgroundColor: colors.card, borderRadius: 28 }),
    [colors.card],
  );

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

  return (
    <BottomSheetModal
      android_keyboardInputMode="adjustResize"
      backdropComponent={Backdrop}
      backgroundStyle={backgroundStyle}
      enableDynamicSizing={snapPoints === undefined}
      handleIndicatorStyle={handleStyle}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      ref={assignRef}
      snapPoints={snapPoints}
      onDismiss={onDismiss}>
      <SheetBody
        contentClassName={contentClassName}
        footer={footer}
        paddingBottom={paddingBottom}
        scrollable={scrollable}
        title={title}
        onAction={handleAction}
        actionLabel={actionLabel}>
        {children}
      </SheetBody>
    </BottomSheetModal>
  );
}

type SheetBodyProps = Pick<
  SheetProps,
  'actionLabel' | 'contentClassName' | 'footer' | 'scrollable' | 'title'
> &
  PropsWithChildren<{
    paddingBottom: number;
    onAction: () => void;
  }>;

function SheetBody({
  actionLabel,
  children,
  contentClassName,
  footer,
  paddingBottom,
  scrollable,
  title,
  onAction,
}: SheetBodyProps) {
  if (scrollable) {
    return (
      <View style={{ flex: 1 }}>
        <SheetHeader actionLabel={actionLabel} title={title} onAction={onAction} />
        <BottomSheetScrollView
          contentContainerStyle={{ paddingBottom: footer ? 8 : paddingBottom }}
          keyboardShouldPersistTaps="handled">
          <SheetContent className={contentClassName}>{children}</SheetContent>
        </BottomSheetScrollView>
        <SheetFooter footer={footer} paddingBottom={paddingBottom} />
      </View>
    );
  }
  return (
    <BottomSheetView style={{ paddingBottom: footer ? paddingBottom : 0 }}>
      <SheetHeader actionLabel={actionLabel} title={title} onAction={onAction} />
      <SheetContent className={contentClassName} paddingBottom={footer ? 8 : paddingBottom}>
        {children}
      </SheetContent>
      <SheetFooter footer={footer} />
    </BottomSheetView>
  );
}

function SheetHeader({
  actionLabel,
  title,
  onAction,
}: Pick<SheetProps, 'actionLabel' | 'title'> & { onAction: () => void }) {
  if (!title) return null;
  return (
    <View className="flex-row items-center justify-between px-5 pb-3 pt-1">
      <Text className="font-sans-extrabold text-[20px] text-foreground">{title}</Text>
      {actionLabel ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
          <Text className="font-sans-semibold text-[15px] text-primary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function SheetContent({
  children,
  className,
  paddingBottom,
}: PropsWithChildren<{ className?: string; paddingBottom?: number }>) {
  return (
    <View
      className={cn('px-5', className)}
      style={paddingBottom === undefined ? undefined : { paddingBottom }}>
      {children}
    </View>
  );
}

function SheetFooter({
  footer,
  paddingBottom,
}: Pick<SheetProps, 'footer'> & { paddingBottom?: number }) {
  if (!footer) return null;
  return (
    <View className="px-5 pt-2" style={paddingBottom === undefined ? undefined : { paddingBottom }}>
      {footer}
    </View>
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
