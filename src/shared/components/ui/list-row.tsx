import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Icon3D, type Icon3DName } from '@/shared/components/ui/icon-3d';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Ícone 3D à esquerda (linhas de item/ambiente). */
  icon3d?: Icon3DName;
  /** Ícone flat dentro de um quadrado cinza (linhas de preferência). */
  icon?: AppIconName;
  /** Substitui qualquer ícone (avatar, thumbnail). */
  leading?: ReactNode;
  /** Texto curto à direita, antes do chevron ("Hoje", "7", "Claro"). */
  value?: string;
  valueClassName?: string;
  /** Conteúdo à direita que substitui `value` e o chevron (switch, radio, badge). */
  trailing?: ReactNode;
  chevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  className?: string;
  accessibilityLabel?: string;
};

const ICON_3D_SIZE = 40;

export function ListRow({
  title,
  subtitle,
  icon3d,
  icon,
  leading,
  value,
  valueClassName,
  trailing,
  chevron,
  destructive = false,
  disabled = false,
  onPress,
  className,
  accessibilityLabel,
}: ListRowProps) {
  // Sem `trailing`, o chevron aparece por padrão em linhas clicáveis.
  const showChevron = trailing === undefined && (chevron ?? onPress !== undefined);

  const content = (
    <>
      {leading ??
        (icon3d ? (
          <Icon3D name={icon3d} size={ICON_3D_SIZE} />
        ) : icon ? (
          <View className="h-8 w-8 items-center justify-center rounded-xs bg-secondary">
            <AppIcon
              color={destructive ? colors.destructive : colors.foreground}
              name={icon}
              size={18}
            />
          </View>
        ) : null)}
      <View className="min-w-0 flex-1">
        <Text
          className={cn(
            'font-sans-bold text-[15px] leading-5',
            destructive ? 'text-destructive' : 'text-foreground',
          )}
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            className="mt-0.5 font-sans text-[13px] leading-[18px] text-muted-foreground"
            numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ??
        (value ? (
          <Text className={cn('font-sans text-[13px] text-muted-foreground', valueClassName)}>
            {value}
          </Text>
        ) : null)}
      {showChevron ? (
        <AppIcon color={colors.mutedForeground3} name="chevron-right" size={16} />
      ) : null}
    </>
  );

  const classes = cn(
    'min-h-[56px] flex-row items-center gap-3 px-4 py-2',
    disabled && 'opacity-50',
    className,
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        className={cn(classes, 'active:bg-secondary')}
        disabled={disabled}
        onPress={onPress}>
        {content}
      </Pressable>
    );
  }

  return <View className={classes}>{content}</View>;
}

type ListGroupProps = PropsWithChildren<{
  className?: string;
}>;

/** Agrupa `ListRow`s num card branco com divisórias entre as linhas. */
export function ListGroup({ children, className }: ListGroupProps) {
  return (
    <View className={cn('overflow-hidden rounded-xl border border-border-soft bg-card', className)}>
      {children}
    </View>
  );
}

export function ListDivider() {
  return <View className="ml-4 h-px bg-border-soft" />;
}
