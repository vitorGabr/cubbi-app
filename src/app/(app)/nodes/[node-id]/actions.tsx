import { router, useLocalSearchParams } from 'expo-router';
import { Spinner } from 'panelui-native/components/spinner';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDeleteNodeImageMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import { useNodeImagesQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { useTrashNodeMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';
import { getApiErrorMessage } from '@/shared/services/api-error';

/**
 * Menu de ações do detalhe como rota, apresentada em `formSheet` nativo pelo
 * layout. Node e fotos vêm prontos do cache semeado por `/nodes/:id/details`,
 * então abrir o sheet não dispara rede nem precisa receber nada por prop.
 */
export default function NodeActionsScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();
  const insets = useSafeAreaInsets();

  const nodeQuery = useNodeQuery(nodeId);
  const imagesQuery = useNodeImagesQuery(nodeId);
  const node = nodeQuery.data;
  const parentId = node?.parentId ?? null;
  const trashMutation = useTrashNodeMutation(nodeId, parentId);
  const deleteImageMutation = useDeleteNodeImageMutation(nodeId, parentId);

  const heroImage = imagesQuery.data?.[0];
  const isFolder = (node?.childrenCount ?? 0) > 0;

  function confirmTrash(): void {
    Alert.alert(
      'Mover para a lixeira?',
      'Tudo o que estiver guardado dentro vai junto. Você pode restaurar depois.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Mover',
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync()
              // Fecha o sheet e a tela do node excluído de uma vez. Sem pai o
              // node estava no topo: a lista dele é a aba "Tudo".
              .then(() => router.dismissTo(parentId ? `/nodes/${parentId}` : '/environments'))
              .catch((trashError: unknown) =>
                Alert.alert('Não foi possível excluir', getApiErrorMessage(trashError)),
              );
          },
        },
      ],
    );
  }

  function confirmDeleteImage(imageId: string): void {
    Alert.alert('Excluir foto?', 'A foto será removida permanentemente.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          void deleteImageMutation
            .mutateAsync(imageId)
            .then(() => router.back())
            .catch((deleteError: unknown) =>
              Alert.alert('Não foi possível excluir', getApiErrorMessage(deleteError)),
            );
        },
      },
    ]);
  }

  return (
    <View
      accessibilityRole="menu"
      className="flex-1 bg-card px-5 pt-5"
      style={{ paddingBottom: insets.bottom + 12 }}>
      {node ? (
        <View className="border-b border-border-soft pb-3.5">
          <Text className="font-sans-extrabold text-[18px] text-foreground" numberOfLines={1}>
            {node.title}
          </Text>
          {node.description ? (
            <Text
              className="mt-1 font-sans text-[13px] leading-5 text-muted-foreground-2"
              numberOfLines={2}>
              {node.description}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View className="gap-1 pt-2">
        <ActionRow
          icon="move"
          label="Mover para outro local"
          onPress={() => {
            router.back();
            router.push(`/nodes/${nodeId}/move`);
          }}
        />

        {heroImage ? (
          <ActionRow
            icon="gallery"
            label="Excluir foto"
            pending={deleteImageMutation.isPending}
            onPress={() => confirmDeleteImage(heroImage.id)}
          />
        ) : null}

        <ActionRow
          destructive
          description="Vai para a lixeira"
          icon="delete"
          label={isFolder ? 'Excluir pasta' : 'Excluir item'}
          pending={trashMutation.isPending}
          onPress={confirmTrash}
        />
      </View>
    </View>
  );
}

type ActionRowProps = {
  label: string;
  description?: string;
  icon: AppIconName;
  destructive?: boolean;
  pending?: boolean;
  onPress: () => void;
};

function ActionRow({ label, description, icon, destructive, pending, onPress }: ActionRowProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="menuitem"
      accessibilityState={{ busy: pending }}
      className={cn(
        'min-h-16 flex-row items-center gap-3.5 rounded-lg px-2.5 py-2 active:bg-background',
        destructive && 'mt-1 border-t border-destructive-border',
        pending && 'opacity-50',
      )}
      disabled={pending}
      onPress={onPress}>
      <View
        className={cn(
          'h-11 w-11 items-center justify-center rounded-md',
          destructive ? 'bg-destructive-muted' : 'bg-accent',
        )}>
        {pending ? (
          <Spinner
            size="sm"
            className={
              destructive
                ? 'border-destructive/24 border-t-destructive'
                : 'border-accent-border/40 border-t-accent-foreground'
            }
          />
        ) : (
          <AppIcon
            color={destructive ? colors.destructive : colors.accentForeground}
            name={icon}
            size={21}
          />
        )}
      </View>
      <View className="min-w-0 flex-1">
        <Text
          className={cn(
            'font-sans-bold text-[15px]',
            destructive ? 'text-destructive' : 'text-foreground',
          )}>
          {label}
        </Text>
        {description ? (
          <Text
            className="mt-0.5 font-sans text-xs leading-5 text-muted-foreground-2"
            numberOfLines={2}>
            {description}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
