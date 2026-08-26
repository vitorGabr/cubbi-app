import { BottomSheet, Item, Spinner } from 'panelui-native';
import { View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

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

const disabledStyle = { opacity: 0.5 };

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
          {items.map((item) => (
            <Item
              accessibilityLabel={item.label}
              accessibilityRole="menuitem"
              accessibilityState={{ busy: item.pending, disabled: item.disabled }}
              disabled={item.disabled || item.pending}
              key={item.key}
              size="sm"
              // Mesmo motivo do Button: a `AnimatedPressable` do PanelUI publica
              // `opacity: 1` no estilo animado e apaga a classe da variante
              // `disabled`. Só o `style` do chamador vem depois dela.
              style={item.disabled || item.pending ? disabledStyle : undefined}
              className={cn(
                'min-h-16 px-2.5',
                item.destructive && 'mt-1 rounded-none border-t border-destructive-border',
              )}
              onPress={item.onPress}>
              <Item.Media
                variant="icon"
                className={cn(
                  'h-11 w-11 border-transparent',
                  item.destructive ? 'bg-destructive-soft' : 'bg-accent',
                )}>
                {item.pending ? (
                  <Spinner
                    size="sm"
                    className={
                      item.destructive
                        ? 'border-destructive/24 border-t-destructive'
                        : 'border-accent-border/40 border-t-accent-foreground'
                    }
                  />
                ) : (
                  <AppIcon
                    color={item.destructive ? colors.destructive : colors.accentForeground}
                    name={item.icon}
                    size={21}
                  />
                )}
              </Item.Media>
              <Item.Content>
                <Item.Title
                  size="base"
                  weight="semibold"
                  className={item.destructive ? 'text-destructive' : undefined}>
                  {item.label}
                </Item.Title>
                {item.description ? (
                  <Item.Description numberOfLines={2}>{item.description}</Item.Description>
                ) : null}
              </Item.Content>
            </Item>
          ))}
        </View>
      </BottomSheet.Content>
    </BottomSheet>
  );
}
