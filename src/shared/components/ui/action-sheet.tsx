import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Icon3D, type Icon3DName } from '@/shared/components/ui/icon-3d';
import { Sheet, useSheet } from '@/shared/components/ui/sheet';
import { Spinner } from '@/shared/components/ui/spinner';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

export type ActionSheetItem = {
  key: string;
  label: string;
  description?: string;
  icon: AppIconName;
  icon3D?: Icon3DName;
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

/** Menu de ações controlado por `visible` (menu ⋮ do item, escolher origem da foto). */
export function ActionSheet({ visible, title, subtitle, items, onClose }: ActionSheetProps) {
  const { ref, present, dismiss, onDismiss } = useSheet();

  useEffect(() => {
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

  return (
    <Sheet
      actionLabel=""
      ref={ref}
      title={title}
      onDismiss={() => {
        onDismiss();
        onClose();
      }}>
      {subtitle ? (
        <Text className="-mt-2 mb-2 font-sans text-[14px] text-muted-foreground">{subtitle}</Text>
      ) : null}
      <View className="gap-1">
        {items.map((item) => {
          const inactive = item.disabled || item.pending;
          const tint = inactive
            ? colors.mutedForeground3
            : item.destructive
              ? colors.destructive
              : colors.accentForeground;

          return (
            <Pressable
              accessibilityLabel={item.label}
              accessibilityRole="menuitem"
              accessibilityState={{ busy: item.pending, disabled: item.disabled }}
              disabled={inactive}
              key={item.key}
              className={cn(
                'min-h-16 flex-row items-center gap-3.5 rounded-lg px-3 active:bg-secondary',
                item.destructive && 'mt-1 border-t border-border-soft',
              )}
              onPress={item.onPress}>
              <View
                className={cn(
                  'h-11 w-11 items-center justify-center rounded-md',
                  inactive
                    ? 'bg-secondary'
                    : item.destructive
                      ? 'bg-destructive-soft'
                      : 'bg-accent',
                )}>
                {item.pending ? (
                  <Spinner color={tint} size="sm" />
                ) : item.icon3D ? (
                  <View className={cn(inactive && 'opacity-50')}>
                    <Icon3D name={item.icon3D} size={40} />
                  </View>
                ) : (
                  <AppIcon color={tint} name={item.icon} size={21} />
                )}
              </View>
              <View className="min-w-0 flex-1">
                <Text
                  className={cn(
                    'font-sans-semibold text-[16px] text-foreground',
                    item.destructive && 'text-destructive',
                    inactive && 'text-muted-foreground-3',
                  )}>
                  {item.label}
                </Text>
                {item.description ? (
                  <Text
                    className="mt-0.5 font-sans text-[13px] text-muted-foreground"
                    numberOfLines={2}>
                    {item.description}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}
