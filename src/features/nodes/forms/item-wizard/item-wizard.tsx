import { useEffect, useState } from 'react';
import { BackHandler, Keyboard, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import * as v from 'valibot';

import { ItemLocationGroup } from '@/features/nodes/forms/item-wizard/item-location-group';
import { ItemNameGroup } from '@/features/nodes/forms/item-wizard/item-name-group';
import { ItemNoteGroup } from '@/features/nodes/forms/item-wizard/item-note-group';
import { ItemVisualGroup } from '@/features/nodes/forms/item-wizard/item-visual-group';
import {
  ITEM_LOCATION_DEFAULTS,
  ITEM_NAME_DEFAULTS,
  ITEM_NOTE_DEFAULTS,
  ITEM_VISUAL_DEFAULTS,
  ITEM_WIZARD_STEPS,
  type ItemWizardStep,
  type ItemWizardValues,
} from '@/features/nodes/forms/item-wizard/item-wizard.types';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useSaveNodePhotoMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { itemWizardSchema } from '@/features/nodes/schemas/node.schema';
import { withItemIcon } from '@/features/nodes/services/item-icon';
import type { Node } from '@/features/nodes/types/node.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { Button } from '@/shared/components/ui/button';
import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/lib/cn';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ItemWizardProps = {
  initialParentId?: string;
  initialTitle?: string;
  onClose: () => void;
  onSuccess: (node: Node, result: { photoFailed: boolean }) => void;
};

/** Campos validados ao tocar em "Continuar" em cada etapa. */
const STEP_FIELDS = {
  visual: [],
  name: ['name.title'],
  location: ['location.parentId'],
  note: ['note.description'],
} as const satisfies Record<ItemWizardStep, readonly string[]>;

export function ItemWizard({
  initialParentId = '',
  initialTitle = '',
  onClose,
  onSuccess,
}: ItemWizardProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [serverError, setServerError] = useState<string>();
  const createMutation = useCreateNodeMutation();
  const savePhotoMutation = useSaveNodePhotoMutation();
  const rootsQuery = useRootNodesQuery();

  const step = ITEM_WIZARD_STEPS[stepIndex] ?? 'visual';
  const isLast = stepIndex === ITEM_WIZARD_STEPS.length - 1;

  const form = useAppForm({
    defaultValues: {
      visual: ITEM_VISUAL_DEFAULTS,
      name: { ...ITEM_NAME_DEFAULTS, title: initialTitle },
      location: { ...ITEM_LOCATION_DEFAULTS, parentId: initialParentId },
      note: ITEM_NOTE_DEFAULTS,
    } satisfies ItemWizardValues,
    onSubmit: async ({ value }) => {
      setServerError(undefined);
      try {
        // Cada etapa valida seus próprios campos; aqui o contrato completo é a última barreira.
        const data = v.parse(itemWizardSchema, value);
        const saved = await createMutation.mutateAsync({
          title: data.name.title,
          description: data.note.description || null,
          parentId: data.location.parentId,
          metadata: withItemIcon(undefined, data.visual.icon),
        });

        let photoFailed = false;
        if (data.visual.photo) {
          try {
            await savePhotoMutation.mutateAsync({
              nodeId: saved.id,
              parentId: saved.parentId,
              upload: data.visual.photo,
              removeImageIds: [],
            });
          } catch {
            photoFailed = true;
          }
        }

        onSuccess(saved, { photoFailed });
      } catch (error) {
        setServerError(getApiErrorMessage(error));
      }
    },
  });

  function goBack(): void {
    Keyboard.dismiss();
    if (stepIndex === 0) {
      onClose();
      return;
    }
    setStepIndex((current) => current - 1);
  }

  async function goNext(): Promise<void> {
    const fields = STEP_FIELDS[step];
    const results = await Promise.all(fields.map((field) => form.validateField(field, 'submit')));
    if (results.some((errors) => errors.length > 0)) {
      return;
    }
    if (isLast) {
      await form.handleSubmit();
      return;
    }
    Keyboard.dismiss();
    setStepIndex((current) => current + 1);
  }

  function skipNote(): void {
    form.setFieldValue('note.description', '');
    void form.handleSubmit();
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stepIndex === 0) {
        return false;
      }
      setStepIndex((current) => current - 1);
      return true;
    });
    return () => subscription.remove();
  }, [stepIndex]);

  return (
    <View className="flex-1">
      <WizardHeader
        current={stepIndex}
        total={ITEM_WIZARD_STEPS.length}
        onBack={goBack}
        onSkip={isLast ? skipNote : undefined}
      />

      <ScrollView
        contentContainerClassName="grow pb-4 pt-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInRight.duration(220)} key={step}>
          {step === 'visual' ? <ItemVisualGroup fields="visual" form={form} /> : null}

          {step === 'name' ? (
            <form.Subscribe selector={(state) => state.values.visual}>
              {(visual) => (
                <ItemNameGroup
                  fields="name"
                  form={form}
                  icon={visual.icon}
                  photo={visual.photo}
                  onSubmitEditing={() => void goNext()}
                />
              )}
            </form.Subscribe>
          ) : null}

          {step === 'location' ? (
            <form.Subscribe selector={(state) => state.values.name.title}>
              {(title) => <ItemLocationGroup fields="location" form={form} itemTitle={title} />}
            </form.Subscribe>
          ) : null}

          {step === 'note' ? (
            <form.Subscribe
              selector={(state) =>
                [
                  state.values.visual,
                  state.values.name.title,
                  state.values.location.parentId,
                ] as const
              }>
              {([visual, title, parentId]) => (
                <ItemNoteGroup
                  environmentTitle={rootsQuery.data?.find((root) => root.id === parentId)?.title}
                  fields="note"
                  form={form}
                  icon={visual.icon}
                  itemTitle={title}
                  photo={visual.photo}
                />
              )}
            </form.Subscribe>
          ) : null}
        </Animated.View>

        {serverError ? (
          <View className="pt-4">
            <FormError message={serverError} />
          </View>
        ) : null}
      </ScrollView>

      <View className="pb-2 pt-2">
        {isLast ? (
          <form.AppForm>
            <form.SubmitButton label="Salvar item" pending={savePhotoMutation.isPending} />
          </form.AppForm>
        ) : (
          <Button label="Continuar" onPress={() => void goNext()} />
        )}
      </View>
    </View>
  );
}

type WizardHeaderProps = {
  current: number;
  total: number;
  onBack: () => void;
  onSkip?: () => void;
};

function WizardHeader({ current, total, onBack, onSkip }: WizardHeaderProps) {
  const first = current === 0;
  return (
    <View className="gap-3.5 pt-2">
      <View className="flex-row items-center justify-between">
        <IconButton
          accessibilityLabel={first ? 'Fechar' : 'Voltar'}
          icon={first ? 'close' : 'back'}
          onPress={onBack}
        />
        <Text className="font-sans-bold text-[13px] text-muted-foreground">
          {current + 1} de {total}
        </Text>
        <View className="min-w-10 items-end">
          {onSkip ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={onSkip}>
              <Text className="font-sans-semibold text-[15px] text-primary">Pular</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <View
        accessibilityLabel={`Etapa ${current + 1} de ${total}`}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: total, now: current + 1 }}
        className="flex-row gap-1.5">
        {Array.from({ length: total }, (_, index) => (
          <View
            className={cn('h-1 flex-1 rounded-full', index <= current ? 'bg-primary' : 'bg-border')}
            key={index}
          />
        ))}
      </View>
    </View>
  );
}
