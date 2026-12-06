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
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';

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
  const backdropColor = useCSSVariable('--color-backdrop') as string;
  return (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      opacity={1}
      pressBehavior="close"
      style={[props.style, { backgroundColor: backdropColor }]}
    />
  );
}

export function Sheet({
  ref,
  title,
  actionLabel,
  onAction,
  footer,
  scrollable = false,
  snapPoints,
  onDismiss,
  contentClassName,
  children,
}: SheetProps) {
  const { t } = useTranslation('common');
  const [handleColor, sheetColor, borderColor] = useCSSVariable([
    '--color-placeholder-border',
    '--color-popover',
    '--color-border',
  ]) as string[];
  const { top: topInset } = useSafeAreaInsets();
  const innerRef = useRef<BottomSheetModal>(null);

  const handleStyle = useMemo(
    () => ({ width: 36, height: 5, backgroundColor: handleColor }),
    [handleColor],
  );
  const backgroundStyle = useMemo(
    () => ({
      backgroundColor: sheetColor,
      borderRadius: 32,
      borderWidth: 1,
      borderColor,
    }),
    [borderColor, sheetColor],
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
      topInset={topInset}
      onDismiss={onDismiss}>
      <SheetBody
        contentClassName={contentClassName}
        footer={footer}
        scrollable={scrollable}
        title={title}
        onAction={handleAction}
        actionLabel={actionLabel ?? t('cancel')}>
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
    onAction: () => void;
  }>;

function SheetBody({
  actionLabel,
  children,
  contentClassName,
  footer,
  scrollable,
  title,
  onAction,
}: SheetBodyProps) {
  // Lido aqui dentro, no portal da raiz: na tela de uma aba nativa do iOS o SafeAreaProvider da
  // aba soma a altura da tab bar, mas o sheet é desenhado por cima dela.
  const insets = useSafeAreaInsets();
  const paddingBottom = Math.max(insets.bottom, 16);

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
    <View className="flex-row items-center justify-between px-6 pb-3 pt-2">
      <Text className="font-sans-semibold text-body text-foreground">{title}</Text>
      {actionLabel ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
          <Text className="font-sans-medium text-subhead text-muted-foreground">{actionLabel}</Text>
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
