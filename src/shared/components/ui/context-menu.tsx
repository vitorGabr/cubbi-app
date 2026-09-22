import { type Href, Link } from 'expo-router';
import { cloneElement, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { hasNativeContextMenu } from '@/shared/lib/native-header';

type ContextMenuChildProps = {
  onLongPress?: () => void;
  delayLongPress?: number;
  accessibilityHint?: string;
};

type ContextMenuProps = {
  href: Href;
  menu?: NodeMenu;
  onPress?: () => void;
  preview?: ReactNode;
  previewSize?: { width: number; height: number };
  children: ReactElement<ContextMenuChildProps>;
};

export function ContextMenu({
  href,
  menu,
  onPress,
  preview,
  previewSize,
  children,
}: ContextMenuProps) {
  const { t } = useTranslation('ui');

  if (!menu) {
    return (
      <Link asChild push href={href} onPress={onPress}>
        {children}
      </Link>
    );
  }

  if (!hasNativeContextMenu) {
    return (
      <Link asChild push href={href} onPress={onPress}>
        {cloneElement(children, {
          accessibilityHint: t('contextMenu.longPressHint'),
          delayLongPress: 300,
          onLongPress: menu.open,
        })}
      </Link>
    );
  }

  return (
    <Link asChild push href={href} onPress={onPress}>
      <Link.Trigger>{children}</Link.Trigger>
      {preview ? <Link.Preview style={previewSize}>{preview}</Link.Preview> : null}
      <Link.Menu>
        {menu.items.map((item) => (
          <Link.MenuAction
            destructive={item.destructive}
            disabled={item.disabled || item.pending}
            icon={item.symbol}
            key={item.key}
            subtitle={item.description}
            onPress={item.onPress}>
            {item.label}
          </Link.MenuAction>
        ))}
      </Link.Menu>
    </Link>
  );
}
