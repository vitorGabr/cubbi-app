import { useState } from 'react';
import { Text, View } from 'react-native';

import { NodeImagePicker } from '@/features/nodes/components/node-image-picker';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useSaveNodePhotoMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import { useUpdateNodeMutation } from '@/features/nodes/hooks/use-update-node-mutation';
import { nodeFormSchema } from '@/features/nodes/schemas/node.schema';
import {
  resolveNodePhotoEdit,
  type NodePhotoDraft,
} from '@/features/nodes/services/node-photo-edit';
import type { Node, NodeImage } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { Divider } from '@/shared/components/ui/divider';
import { getApiErrorMessage } from '@/shared/services/api-error';

type NodeFormProps = {
  /** Onde o node será criado. Ignorado na edição, que nunca troca de pai. */
  parentId: string;
  node?: Node;
  images?: NodeImage[];
  onSuccess: (node: Node) => void;
};

export function NodeForm({ parentId, node, images = [], onSuccess }: NodeFormProps) {
  const [photoDraft, setPhotoDraft] = useState<NodePhotoDraft>();
  const [serverError, setServerError] = useState<string>();
  const createMutation = useCreateNodeMutation();
  const updateMutation = useUpdateNodeMutation(node?.id ?? '');
  const savePhotoMutation = useSaveNodePhotoMutation();
  const photoEdit = resolveNodePhotoEdit(images, photoDraft);
  const form = useAppForm({
    defaultValues: {
      title: node?.title ?? '',
      description: node?.description ?? '',
    },
    validators: {
      onSubmit: nodeFormSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        const input = {
          title: value.title.trim(),
          description: value.description.trim() || null,
        };
        const savedNode = node
          ? await updateMutation.mutateAsync(input)
          : await createMutation.mutateAsync({ ...input, parentId });

        if (photoDraft !== undefined) {
          try {
            await savePhotoMutation.mutateAsync({
              nodeId: savedNode.id,
              parentId: savedNode.parentId,
              upload: photoEdit.upload,
              removeImageIds: photoEdit.removeImageIds,
            });
          } catch (error) {
            setServerError(
              `As outras alterações foram salvas, mas não foi possível alterar a foto. ${getApiErrorMessage(error)}`,
            );
            return;
          }
        }

        onSuccess(savedNode);
      } catch (error) {
        setServerError(getApiErrorMessage(error));
      }
    },
  });

  return (
    <View className="gap-5">
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            autoFocus={!node}
            label="Nome do item"
            maxLength={200}
            placeholder="Ex.: Óculos de sol"
          />
        )}
      </form.AppField>

      <View className="gap-2">
        <Text className="font-sans-bold text-[13px] text-muted-foreground">Onde guardou?</Text>
        <NodeImagePicker
          value={photoEdit.preview}
          onChange={(nextImage) => {
            if (nextImage) {
              setPhotoDraft(nextImage);
              return;
            }

            // Ao descartar uma seleção nova, voltamos para a foto salva. A
            // lixeira sobre a própria foto salva continua significando remoção.
            setPhotoDraft(photoDraft ? undefined : null);
          }}
        />
        <Divider className="px-1 py-0.5" label="ou descreva" />
        <form.AppField name="description">
          {(field) => (
            <field.TextField
              label="Descrição do local"
              maxLength={2000}
              multiline
              placeholder="Ex.: no bolso da mochila cinza…"
            />
          )}
        </form.AppField>
      </View>

      <Text className="font-sans text-xs leading-5 text-muted-foreground-3">
        Qualquer item pode guardar outros dentro dele — basta abrir este e adicionar mais coisas.
      </Text>

      <FormError message={serverError} />

      <form.AppForm>
        <form.SubmitButton
          label={node ? 'Salvar alterações' : 'Salvar item'}
          pending={savePhotoMutation.isPending}
        />
      </form.AppForm>
    </View>
  );
}
