import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { GlyphTile, type GlyphName } from '@/shared/components/ui/glyph';
import { cn } from '@/shared/lib/cn';

type ListRowProps = {
  title: string;
  subtitle?: string;

  glyph?: GlyphName;

  icon?: AppIconName;

  leading?: ReactNode;

  value?: string;
  valueClassName?: string;

  trailing?: ReactNode;
  chevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  className?: string;
  accessibilityLabel?: string;
};

const GLYPH_TILE_SIZE = 44;

export function ListRow({
  title,
  subtitle,
  glyph,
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
  const showChevron = trailing === undefined && (chevron ?? onPress !== undefined);
  const classes = cn(
    'min-h-[56px] flex-row items-center gap-3.5 px-4 py-2.5',
    disabled && 'opacity-50',
    className,
  );

  return (
    <ListRowContainer
      accessibilityLabel={accessibilityLabel ?? title}
      classes={classes}
      disabled={disabled}
      onPress={onPress}>
      <ListRowContent
        destructive={destructive}
        icon={icon}
        glyph={glyph}
        leading={leading}
        showChevron={showChevron}
        subtitle={subtitle}
        title={title}
        trailing={trailing}
        value={value}
        valueClassName={valueClassName}
      />
    </ListRowContainer>
  );
}

type ListRowContentProps = Omit<
  ListRowProps,
  'chevron' | 'disabled' | 'onPress' | 'className' | 'accessibilityLabel'
> & {
  destructive: boolean;
  showChevron: boolean;
};

function ListRowContent({
  title,
  subtitle,
  glyph,
  icon,
  leading,
  value,
  valueClassName,
  trailing,
  destructive,
  showChevron,
}: ListRowContentProps) {
  return (
    <>
      {leading ??
        (glyph ? (
          <GlyphTile name={glyph} size={GLYPH_TILE_SIZE} />
        ) : icon ? (
          <AppIcon
            colorClassName={destructive ? 'accent-destructive' : 'accent-foreground'}
            name={icon}
            size={22}
          />
        ) : null)}
      <View className="min-w-0 flex-1">
        <Text
          className={cn(
            'font-sans-medium text-subhead leading-5',
            destructive ? 'text-destructive' : 'text-foreground',
          )}
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            className="mt-0.5 font-sans text-footnote leading-4.5 text-muted-foreground"
            numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ??
        (value ? (
          <Text className={cn('font-sans text-footnote text-muted-foreground', valueClassName)}>
            {value}
          </Text>
        ) : null)}
      {showChevron ? (
        <AppIcon colorClassName="accent-muted-foreground" name="chevron-right" size={18} />
      ) : null}
    </>
  );
}

type ListRowContainerProps = PropsWithChildren<{
  accessibilityLabel: string;
  classes: string;
  disabled: boolean;
  onPress?: () => void;
}>;

function ListRowContainer({
  children,
  accessibilityLabel,
  classes,
  disabled,
  onPress,
}: ListRowContainerProps) {
  if (onPress) {
    return (
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        className={cn(classes, 'active:bg-card')}
        disabled={disabled}
        onPress={onPress}>
        {children}
      </Pressable>
    );
  }

  return <View className={classes}>{children}</View>;
}

type ListGroupProps = PropsWithChildren<{
  className?: string;
}>;

export function ListGroup({ children, className }: ListGroupProps) {
  return (
    <View className={cn('overflow-hidden rounded-2xl border border-border bg-card', className)}>
      {children}
    </View>
  );
}

export function ListDivider() {
  return <View className="ml-4 h-px bg-border" />;
}
