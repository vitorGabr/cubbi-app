import { revalidateLogic } from '@tanstack/react-form';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, View } from 'react-native';

import { NodeCreateProgress } from '@/features/nodes/components/node-create-progress';
import { nodeCreateFormOptions } from '@/features/nodes/forms/node-create-form-options';
import {
  NodeLocationStep,
  type NodeLocationOption,
} from '@/features/nodes/forms/node-location-step';
import { NodeNameStep } from '@/features/nodes/forms/node-name-step';
import { NodePhotoStep } from '@/features/nodes/forms/node-photo-step';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useUploadNodeImageMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import { useNodePathQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { nodeCreateFormSchema } from '@/features/nodes/schemas/node.schema';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { useAppForm } from '@/shared/components/form';
import { Screen } from '@/shared/components/ui/screen';
import { getApiErrorMessage } from '@/shared/services/api-error';

type CreateStep = 1 | 2 | 3;

export default function CreateNodeScreen() {
  // `parentId` é opcional: sem ele o cadastro começa no topo da árvore.
  const params = useLocalSearchParams<{ parentId?: string }>();
  const parentId = params.parentId ?? '';
  const [step, setStep] = useState<CreateStep>(1);
  const [serverError, setServerError] = useState<string>();
  const createMutation = useCreateNodeMutation();
  const uploadMutation = useUploadNodeImageMutation();
  const parentPathQuery = useNodePathQuery(parentId);
  const rootLocationsQuery = useRootNodesQuery();

  const form = useAppForm({
    ...nodeCreateFormOptions,
    defaultValues: {
      identification: { title: '' },
      photo: { image: null as LocalNodeImage | null },
      location: { description: '', parentId },
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: nodeCreateFormSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(undefined);

      try {
        const savedNode = await createMutation.mutateAsync({
          title: value.identification.title.trim(),
          description: value.location.description.trim() || null,
          // Sem espaço escolhido o item nasce no topo e entra na lista de "sem local".
          parentId: value.location.parentId || null,
        });

        if (value.photo.image) {
          try {
            await uploadMutation.mutateAsync({
              nodeId: savedNode.id,
              parentId: savedNode.parentId,
              image: value.photo.image,
            });
          } catch (error) {
            Alert.alert('Item salvo sem a foto', getApiErrorMessage(error));
          }
        }

        router.replace(`/nodes/${savedNode.id}`);
      } catch (error) {
        setServerError(getApiErrorMessage(error));
      }
    },
  });
  const originalLocationLabel = formatLocationPath(parentPathQuery.data ?? []);
  const locations = uniqueLocations([
    // A origem entra como opção com o caminho inteiro, para o usuário reconhecer de onde veio.
    ...(originalLocationLabel ? [{ id: parentId, title: originalLocationLabel }] : []),
    ...(rootLocationsQuery.data ?? []),
  ]);

  function goBack(): void {
    Keyboard.dismiss();

    if (step === 1) {
      router.back();
      return;
    }

    setStep((current) => (current - 1) as CreateStep);
  }

  function goToNextStep(): void {
    Keyboard.dismiss();
    setStep((current) => Math.min(current + 1, 3) as CreateStep);
  }

  return (
    <>
      <StatusBar style={step === 2 ? 'light' : 'dark'} />

      {step === 1 && (
        <Screen className="bg-white" contentClassName="px-0">
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View className="px-7">
              <NodeCreateProgress step={step} onBack={goBack} />
            </View>
            <NodeNameStep form={form} onContinue={goToNextStep} />
          </KeyboardAvoidingView>
        </Screen>
      )}

      {step === 2 && (
        <Screen className="bg-foreground" contentClassName="px-5">
          <NodeCreateProgress inverse step={step} onBack={goBack} />
          <NodePhotoStep form={form} onContinue={goToNextStep} />
        </Screen>
      )}

      {step === 3 && (
        <Screen className="bg-white" contentClassName="px-0">
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View className="px-7">
              <NodeCreateProgress step={step} onBack={goBack} />
            </View>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <NodeLocationStep
                  form={form}
                  locations={locations}
                  locationsUnavailable={Boolean(parentPathQuery.error ?? rootLocationsQuery.error)}
                  pending={isSubmitting || uploadMutation.isPending}
                  serverError={serverError}
                />
              )}
            </form.Subscribe>
          </KeyboardAvoidingView>
        </Screen>
      )}
    </>
  );
}

function formatLocationPath(path: NodeLocationOption[]): string {
  return path.map((item) => item.title).join('  ›  ');
}

function uniqueLocations(locations: NodeLocationOption[]): NodeLocationOption[] {
  return [...new Map(locations.map((location) => [location.id, location])).values()];
}
