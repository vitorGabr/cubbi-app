import { BottomSheet } from 'panelui-native/components/bottom-sheet';
import { Item } from 'panelui-native/components/item';
import { Spinner } from 'panelui-native/components/spinner';
import { View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

export type ActionSheetItem = {
  key: string;
  label: string;
  description?: string;
  icon: AppIconName;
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

export function ActionSheet({ visible, title, subtitle, items, onClose }: ActionSheetProps) {
  return (
    <BottomSheet
      open={visible}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}>
      <BottomSheet.Content
        accessibilityRole="menu"
        showClose={false}
        size="auto"
        className="px-2.5 shadow-none">
        {title ? (
          <BottomSheet.Header
            className="border-b border-border-soft px-2.5 pe-2.5"
            description={subtitle}
            title={title}
          />
        ) : null}

        <View className={cn('gap-1', title ? 'pt-2' : 'pt-0')}>
          {items.map((item) => {
            const inactive = item.disabled || item.pending;

            return (
              <Item
                accessibilityLabel={item.label}
                accessibilityRole="menuitem"
                accessibilityState={{ busy: item.pending, disabled: item.disabled }}
                disabled={inactive}
                key={item.key}
                size="sm"
                className={cn(
                  'min-h-16 px-2.5',
                  item.destructive && 'mt-1 rounded-none border-t border-destructive-border',
                )}
                onPress={item.onPress}>
                <Item.Media
                  variant="icon"
                  className={cn(
                    'h-11 w-11 border-transparent',
                    inactive ? 'bg-muted' : item.destructive ? 'bg-destructive-soft' : 'bg-accent',
                  )}>
                  {item.pending ? (
                    <Spinner className="border-border border-t-muted-foreground-3" size="sm" />
                  ) : (
                    <AppIcon
                      color={
                        inactive
                          ? colors.mutedForeground3
                          : item.destructive
                            ? colors.destructive
                            : colors.accentForeground
                      }
                      name={item.icon}
                      size={21}
                    />
                  )}
                </Item.Media>
                <Item.Content>
                  <Item.Title
                    size="base"
                    weight="semibold"
                    className={cn(
                      item.destructive && 'text-destructive',
                      inactive && 'text-muted-foreground-3',
                    )}>
                    {item.label}
                  </Item.Title>
                  {item.description ? (
                    <Item.Description numberOfLines={2}>{item.description}</Item.Description>
                  ) : null}
                </Item.Content>
              </Item>
            );
          })}
        </View>
      </BottomSheet.Content>
    </BottomSheet>
  );
}
