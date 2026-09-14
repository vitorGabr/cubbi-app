import { Stack } from 'expo-router';
import type { ReactElement } from 'react';

import { type NativeIconName, nativeIcons } from '@/shared/components/ui/native-icons';
import { hasNativeHeader } from '@/shared/lib/native-header';

export type HeaderAction = {
  /** Texto do botão; com `icon`, vira o rótulo de acessibilidade. */
  label: string;
  onPress: () => void;
  icon?: NativeIconName;
  disabled?: boolean;
  /** Destaca a ação principal da tela (ex.: "Salvar"). */
  prominent?: boolean;
};

type NativeHeaderProps = {
  title?: string;
  large?: boolean;
  hideBack?: boolean;
  /** Conteúdo customizado à esquerda, sem o fundo compartilhado dos botões. */
  left?: ReactElement;
  /** Botão à esquerda, para telas sem o voltar nativo (ex.: fechar um modal). */
  leftAction?: HeaderAction;
  actions?: HeaderAction[];
};

/**
 * Configura o header nativo da tela atual do Stack. Não desenha nada: fora do iOS não faz efeito,
 * então cada header customizado continua responsável pela sua versão Android.
 */
export function NativeHeader({
  title = '',
  large = false,
  hideBack = false,
  left,
  leftAction,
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
          // Só inclui as chaves quando precisa: `undefined` sobrescreveria o que o layout definiu.
          ...(hideBack ? { headerBackVisible: false, gestureEnabled: false } : null),
        }}
      />
      {left || leftAction ? (
        <Stack.Toolbar placement="left">
          {leftAction ? toolbarButton(leftAction) : null}
          {left ? <Stack.Toolbar.View hidesSharedBackground>{left}</Stack.Toolbar.View> : null}
        </Stack.Toolbar>
      ) : null}
      {actions.length > 0 ? (
        <Stack.Toolbar placement="right">{actions.map(toolbarButton)}</Stack.Toolbar>
      ) : null}
    </>
  );
}

// O Stack.Toolbar só reconhece `Stack.Toolbar.Button` como filho direto, então o botão é montado
// por uma função e não por um componente próprio.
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
