import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { type ItemIconName, itemIconEntry } from '@/features/nodes/services/item-icon';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

const GRID_COLUMNS = 4;
const GRID_GAP = 10;

type ItemIconGridProps = {
  icons: readonly ItemIconName[];
  value: ItemIconName;
  onChange: (icon: ItemIconName) => void;
  /** Célula extra renderizada no fim da grade (ex.: botão "Mais"); recebe o tamanho da célula. */
  trailing?: (size: number) => ReactNode;
};

export function ItemIconGrid({ icons, value, onChange, trailing }: ItemIconGridProps) {
  const [width, setWidth] = useState(0);
  const size = width > 0 ? Math.floor((width - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS) : 0;

  return (
    <View
      className="flex-row flex-wrap"
      style={{ gap: GRID_GAP }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {size > 0
        ? icons.map((icon) => {
            const selected = icon === value;
            return (
              <Pressable
                accessibilityLabel={itemIconEntry(icon).label}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                className={cn(
                  'items-center justify-center rounded-xl border-2 active:opacity-80',
                  selected ? 'border-primary bg-accent' : 'border-transparent bg-secondary',
                )}
                key={icon}
                style={{ width: size, height: size }}
                onPress={() => onChange(icon)}>
                <Icon3D name={icon} size={Math.round(size * 0.62)} />
                {selected ? (
                  <View className="absolute -right-1.5 -top-1.5 h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-primary">
                    <AppIcon
                      colorClassName="accent-primary-foreground"
                      name="check"
                      size={10}
                      strokeWidth={3}
                    />
                  </View>
                ) : null}
              </Pressable>
            );
          })
        : null}
      {size > 0 ? trailing?.(size) : null}
    </View>
  );
}
