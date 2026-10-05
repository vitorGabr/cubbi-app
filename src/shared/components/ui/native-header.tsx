import { Stack } from 'expo-router';
import type { ReactElement } from 'react';

import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { type NativeIconName, nativeIcons } from '@/shared/components/ui/native-icons';
import { hasNativeHeader } from '@/shared/lib/native-header';

export type HeaderAction = {
  label: string;
  onPress: () => void;
  icon?: NativeIconName;
  disabled?: boolean;
  prominent?: boolean;
};

export type HeaderMenu = NodeMenu & {
  label: string;
  icon?: NativeIconName;
};

type NativeHeaderProps = {
  title?: string;
  titleView?: ReactElement;
  large?: boolean;
  hideBack?: boolean;
  left?: ReactElement;
  leftAction?: HeaderAction;
  right?: ReactElement;
  actions?: HeaderAction[];
  menu?: HeaderMenu;
};

export function NativeHeader({
  title = '',
  titleView,
  large = false,
  hideBack = false,
  left,
  leftAction,
  right,
  actions = [],
  menu,
}: NativeHeaderProps) {
  if (!hasNativeHeader) {
    return null;
  }

  return (
    <>
      <Stack.Screen
        options={{
          title,
          headerTitle: titleView ? () => titleView : undefined,
          headerLargeTitle: large,
          ...(hideBack ? { headerBackVisible: false, gestureEnabled: false } : null),
        }}
      />
      {left || leftAction ? (
        <Stack.Toolbar placement="left">
          {leftAction ? toolbarButton(leftAction) : null}
          {left ? <Stack.Toolbar.View hidesSharedBackground>{left}</Stack.Toolbar.View> : null}
        </Stack.Toolbar>
      ) : null}
      {actions.length > 0 || right || menu ? (
        <Stack.Toolbar placement="right">
          {actions.map(toolbarButton)}
          {menu ? toolbarMenu(menu) : null}
          {right ? <Stack.Toolbar.View hidesSharedBackground>{right}</Stack.Toolbar.View> : null}
        </Stack.Toolbar>
      ) : null}
    </>
  );
}

function toolbarButton(action: HeaderAction) {
  return (
    <Stack.Toolbar.Button
      accessibilityLabel={action.label}
      disabled={action.disabled}
      icon={action.icon ? nativeIcons[action.icon] : undefined}
      iconRenderingMode={action.icon ? 'template' : undefined}
      key={action.icon ?? action.label}
      variant={action.prominent ? 'done' : 'plain'}
      onPress={action.onPress}>
      {action.label}
    </Stack.Toolbar.Button>
  );
}

function toolbarMenu(menu: HeaderMenu) {
  return (
    <Stack.Toolbar.Menu
      accessibilityLabel={menu.label}
      icon={menu.icon ? nativeIcons[menu.icon] : undefined}
      iconRenderingMode={menu.icon ? 'template' : undefined}
      title={menu.icon ? undefined : menu.label}>
      {menu.items.map((item) => (
        <Stack.Toolbar.MenuAction
          destructive={item.destructive}
          disabled={item.disabled || item.pending}
          icon={item.symbol}
          key={item.key}
          subtitle={item.description}
          onPress={item.onPress}>
          {item.label}
        </Stack.Toolbar.MenuAction>
      ))}
    </Stack.Toolbar.Menu>
  );
}
