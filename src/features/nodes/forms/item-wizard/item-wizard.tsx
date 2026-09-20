import { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Keyboard, Pressable, ScrollView, Text, View } from 'react-native';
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
} from '@/features/nodes/forms/item-wizard/item-wizard.types';
import { useCommitPhotos } from '@/features/nodes/hooks/use-commit-photos';
import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { usePhotoSession } from '@/features/nodes/hooks/use-photo-session';
import { itemWizardSchema, type ItemWizardValues } from '@/features/nodes/schemas/node.schema';
import { withItemIcon } from '@/features/nodes/services/item-icon';
import type { PhotoCommitResult } from '@/features/nodes/services/photo-commit';
import { suggestItemIcon } from '@/features/nodes/services/suggest-item-icon';
import {
  endPhotoSession,
  getPhotoSession,
  type PhotoSession,
  startPhotoSession,
  updatePhotoSession,
} from '@/features/nodes/services/photo-session';
import type { LocalNodeImage, Node } from '@/features/nodes/types/node.types';
import { DraftPropertiesSection } from '@/features/properties/components/draft-properties-section';
import { createNodeProperty } from '@/features/properties/services/apis/node-properties';
import {
  endPropertyDraftSession,
  getPropertyDrafts,
  startPropertyDraftSession,
} from '@/features/properties/services/property-draft-session';
import type { PropertyDraft } from '@/features/properties/types/property.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { Button } from '@/shared/components/ui/button';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ItemWizardProps = {
  initialParentId?: string;
  initialTitle?: string;
  onClose: () => void;
  onSuccess: (node: Node) => void;
};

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
  const [propertySessionId] = useState(startPropertyDraftSession);
  const [photoSessionId] = useState(() =>
    startPhotoSession({ nodeId: null, parentId: null, title: '', savedImages: [], photos: [] }),
  );
  const photoSession = usePhotoSession(photoSessionId);
  const createMutation = useCreateNodeMutation();
  const committer = useCommitPhotos();
  const rootsQuery = useRootNodesQuery();
  const iconSuggestedFor = useRef<string>(undefined);

  const step = ITEM_WIZARD_STEPS[stepIndex] ?? 'visual';
  const isLast = stepIndex === ITEM_WIZARD_STEPS.length - 1;
  const cover = coverFileOf(photoSession);

  async function uploadPhotos(
    node: Node,
    input: Pick<PhotoSession, 'savedImages' | 'photos'>,
  ): Promise<void> {
    const result = await committer.commit({ nodeId: node.id, parentId: node.parentId, ...input });
    updatePhotoSession(photoSessionId, {
      savedImages: result.savedImages,
      photos: result.photos,
    });

    if (result.failures.length > 0 && (await askToRetryPhotos(result))) {
      await uploadPhotos(node, result);
    }
  }

  const form = useAppForm({
    defaultValues: {
      visual: ITEM_VISUAL_DEFAULTS,
      name: { ...ITEM_NAME_DEFAULTS, title: initialTitle },
      location: { ...ITEM_LOCATION_DEFAULTS, parentId: initialParentId },
      note: ITEM_NOTE_DEFAULTS,
    } satisfies ItemWizardValues,
    onSubmit: async ({ value }) => {
      setServerError(undefined);
      let saved: Node;
      try {
        // Cada etapa valida seus próprios campos; aqui o contrato completo é a última barreira.
        const data = v.parse(itemWizardSchema, value);
        saved = await createMutation.mutateAsync({
          title: data.name.title,
          description: data.note.description || null,
          parentId: data.location.parentId,
          metadata: withItemIcon(undefined, data.visual.icon),
        });
      } catch (error) {
        setServerError(getApiErrorMessage(error));
        return;
      }

      await saveProperties(saved, getPropertyDrafts(propertySessionId));

      const photos = getPhotoSession(photoSessionId);
      if (photos && photos.photos.length > 0) {
        await uploadPhotos(saved, photos).catch(() => undefined);
      }

      onSuccess(saved);
    },
  });

  function iconChosenByUser(): boolean {
    return form.getFieldMeta('visual.icon')?.isDirty ?? false;
  }

  function suggestIconFor(title: string): void {
    const subject = title.trim();
    if (subject === '' || subject === iconSuggestedFor.current || iconChosenByUser()) {
      return;
    }
    iconSuggestedFor.current = subject;
    void suggestItemIcon(subject).then((icon) => {
      if (icon && subject === iconSuggestedFor.current && !iconChosenByUser()) {
        form.setFieldValue('visual.icon', icon, { dontUpdateMeta: true });
      }
    });
  }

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
    if (step === 'name') {
      suggestIconFor(form.getFieldValue('name.title'));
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

  useEffect(() => () => endPhotoSession(photoSessionId), [photoSessionId]);
  useEffect(() => () => endPropertyDraftSession(propertySessionId), [propertySessionId]);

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
          {step === 'visual' ? (
            <ItemVisualGroup fields="visual" form={form} photoSessionId={photoSessionId} />
          ) : null}

          {step === 'name' ? (
            <form.Subscribe selector={(state) => state.values.visual}>
              {(visual) => (
                <ItemNameGroup
                  fields="name"
                  form={form}
                  icon={visual.icon}
                  photo={cover}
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
                <View className="gap-5">
                  <ItemNoteGroup
                    environmentTitle={rootsQuery.data?.find((root) => root.id === parentId)?.title}
                    fields="note"
                    form={form}
                    icon={visual.icon}
                    itemTitle={title}
                    photo={cover}
                  />
                  <DraftPropertiesSection itemTitle={title} sessionId={propertySessionId} />
                </View>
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
            <form.SubmitButton label={committer.isPending ? committer.label : 'Salvar item'} />
          </form.AppForm>
        ) : (
          <Button label="Continuar" onPress={() => void goNext()} />
        )}
      </View>
    </View>
  );
}

function coverFileOf(session: PhotoSession | undefined): LocalNodeImage | null {
  const cover = session?.photos[0];

  return cover?.source === 'new' ? cover.file : null;
}

async function saveProperties(node: Node, drafts: readonly PropertyDraft[]): Promise<void> {
  const results = await Promise.allSettled(
    drafts.map((draft) => createNodeProperty(node.id, draft)),
  );
  const failure = results.find((result) => result.status === 'rejected');

  if (failure) {
    Alert.alert(
      'Item salvo, mas alguns detalhes não foram salvos',
      'Abra o item para adicionar de novo.',
    );
  }
}

function askToRetryPhotos(result: PhotoCommitResult): Promise<boolean> {
  const missing = result.photos.filter((photo) => photo.source === 'new').length;
  const title =
    missing === 0
      ? 'Item salvo, mas a ordem das fotos não foi salva'
      : `Item salvo, mas ${missing === 1 ? '1 foto não foi enviada' : `${missing} fotos não foram enviadas`}`;

  return new Promise((resolve) => {
    Alert.alert(
      title,
      getApiErrorMessage(result.failures[0]?.error),
      [
        { text: 'Continuar sem elas', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Tentar de novo', onPress: () => resolve(true) },
      ],
      { cancelable: false },
    );
  });
}

type WizardHeaderProps = {
  current: number;
  total: number;
  onBack: () => void;
  onSkip?: () => void;
};

function WizardHeader({ current, total, onBack, onSkip }: WizardHeaderProps) {
  const first = current === 0;
  const backLabel = first ? 'Fechar' : 'Voltar';
  const backIcon = first ? 'close' : 'back';

  return (
    <View className="gap-3.5 pt-2">
      {/* No iOS fechar/voltar, a etapa e "Pular" vão para o header nativo do modal. */}
      <NativeHeader
        actions={onSkip ? [{ label: 'Pular', onPress: onSkip }] : undefined}
        leftAction={{ label: backLabel, icon: backIcon, onPress: onBack }}
        title={`${current + 1} de ${total}`}
      />
      {hasNativeHeader ? null : (
        <View className="flex-row items-center justify-between">
          <IconButton accessibilityLabel={backLabel} icon={backIcon} onPress={onBack} />
          <Text className="font-sans-bold text-footnote text-muted-foreground">
            {current + 1} de {total}
          </Text>
          <View className="min-w-10 items-end">
            {onSkip ? (
              <Pressable accessibilityRole="button" hitSlop={8} onPress={onSkip}>
                <Text className="font-sans-semibold text-subhead text-primary">Pular</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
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
