import { Stack } from 'expo-router';
import type { ReactElement } from 'react';

import { type NativeIconName, nativeIcons } from '@/shared/components/ui/native-icons';
import { hasNativeHeader } from '@/shared/lib/native-header';

export type HeaderAction = {
  label: string;
  onPress: () => void;
  icon?: NativeIconName;
  disabled?: boolean;
  prominent?: boolean;
};

type NativeHeaderProps = {
  title?: string;
  large?: boolean;
  hideBack?: boolean;
  left?: ReactElement;
  leftAction?: HeaderAction;
  right?: ReactElement;
  actions?: HeaderAction[];
};

export function NativeHeader({
  title = '',
  large = false,
  hideBack = false,
  left,
  leftAction,
  right,
  actions = [],
}: NativeHeaderProps) {
  if (!hasNativeHeader) {
    return null;
  }

  return (
    <>
      <Stack.Screen
        options={{
          title,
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
      {actions.length > 0 || right ? (
        <Stack.Toolbar placement="right">
          {actions.map(toolbarButton)}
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
