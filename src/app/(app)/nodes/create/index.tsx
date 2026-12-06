import { useStore } from '@tanstack/react-form';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import * as v from 'valibot';

import { ItemLocationGroup } from '@/features/nodes/forms/item-wizard/item-location-group';
import { ItemNameGroup } from '@/features/nodes/forms/item-wizard/item-name-group';
import { ItemNoteGroup } from '@/features/nodes/forms/item-wizard/item-note-group';
import type { PhotoCaptureStart } from '@/features/nodes/components/photos/item-photos-field';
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
import { useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { usePhotoSession } from '@/features/nodes/hooks/use-photo-session';
import { itemWizardSchema, type ItemWizardValues } from '@/features/nodes/schemas/node.schema';
import { withItemIcon } from '@/features/nodes/services/item-icon';
import type { PhotoCommitResult } from '@/features/nodes/services/photo-commit';
import {
  endPhotoSession,
  getPhotoSession,
  type PhotoSession,
  startPhotoSession,
  updatePhotoSession,
} from '@/features/nodes/services/photo-session';
import type { LocalNodeImage, Node } from '@/features/nodes/types/node.types';
import { DraftPropertiesSection } from '@/features/properties/components/draft-properties-section';
import { refreshPropertyDependents } from '@/features/properties/hooks/refresh-property-dependents';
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
import { Screen } from '@/shared/components/ui/screen';
import { t as translate } from '@/shared/i18n/translate';
import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';
import { hasNativeHeader } from '@/shared/lib/native-header';
import { getApiErrorMessage } from '@/shared/services/api-error';

const STEP_FIELDS = {
  visual: [],
  name: ['name.title'],
  location: ['location.parentId'],
  note: ['note.description'],
} as const satisfies Record<ItemWizardStep, readonly string[]>;

export default function CreateNodeScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const params = useLocalSearchParams<{ parentId?: string; title?: string; start?: string }>();
  // O header nativo é opaco aqui, então a tela começa abaixo dele e o KeyboardAvoidingView (que
  // mede a posição relativa ao pai) precisa descontar a altura do header.
  const headerHeight = useHeaderHeight();
  const [stepIndex, setStepIndex] = useState(0);
  const [serverError, setServerError] = useState<string>();
  const [propertySessionId] = useState(startPropertyDraftSession);
  const [photoSessionId] = useState(() =>
    startPhotoSession({ nodeId: null, parentId: null, title: '', savedImages: [], photos: [] }),
  );
  const photoSession = usePhotoSession(photoSessionId);
  const queryClient = useQueryClient();
  const createMutation = useCreateNodeMutation();
  const committer = useCommitPhotos();

  const step = ITEM_WIZARD_STEPS[stepIndex] ?? 'visual';
  const isLast = stepIndex === ITEM_WIZARD_STEPS.length - 1;
  const cover = coverFileOf(photoSession);

  async function uploadPhotos(
    node: Node,
    input: Pick<PhotoSession, 'savedImages' | 'photos'>,
  ): Promise<void> {
    const result = await committer.commit({
      nodeId: node.id,
      parentId: node.parentId,
      savedImages: input.savedImages,
      photos: input.photos,
    });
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
      name: { ...ITEM_NAME_DEFAULTS, title: params.title ?? '' },
      location: { ...ITEM_LOCATION_DEFAULTS, parentId: params.parentId ?? '' },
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
        haptics.error();
        setServerError(getApiErrorMessage(error));
        return;
      }

      await saveProperties(queryClient, saved, getPropertyDrafts(propertySessionId));

      const photos = getPhotoSession(photoSessionId);
      if (photos && photos.photos.length > 0) {
        await uploadPhotos(saved, photos).catch(() => undefined);
      }

      haptics.success();
      router.replace(`/nodes/${saved.id}/saved`);
    },
  });

  function goBack(): void {
    Keyboard.dismiss();
    if (stepIndex === 0) {
      router.back();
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

  const locationId = useStore(form.store, (state) => state.values.location.parentId);
  const locationQuery = useNodeQuery(locationId || undefined);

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
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={headerHeight}>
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
                <ItemVisualGroup
                  autoStart={photoCaptureStartOf(params.start)}
                  fields="visual"
                  form={form}
                  photoSessionId={photoSessionId}
                />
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
                  selector={(state) => [state.values.visual, state.values.name.title] as const}>
                  {([visual, title]) => (
                    <View className="gap-5">
                      <ItemNoteGroup
                        environmentTitle={locationQuery.data?.title}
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
                <form.SubmitButton
                  label={committer.isPending ? committer.label : t('nodes:itemWizard.save')}
                />
              </form.AppForm>
            ) : (
              <Button label={t('nodes:itemWizard.next')} onPress={() => void goNext()} />
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function photoCaptureStartOf(value: string | undefined): PhotoCaptureStart | undefined {
  return value === 'camera' || value === 'gallery' ? value : undefined;
}

function coverFileOf(session: PhotoSession | undefined): LocalNodeImage | null {
  const cover = session?.photos[0];

  return cover?.source === 'new' ? cover.file : null;
}

async function saveProperties(
  queryClient: QueryClient,
  node: Node,
  drafts: readonly PropertyDraft[],
): Promise<void> {
  const results = await Promise.allSettled(
    drafts.map((draft) => createNodeProperty(node.id, draft)),
  );

  if (drafts.length > 0) {
    void refreshPropertyDependents(
      queryClient,
      node.id,
      drafts.map((draft) => draft.kind),
    );
  }
  const failure = results.find((result) => result.status === 'rejected');

  if (failure) {
    Alert.alert(
      translate('nodes:itemWizard.propertiesFailedTitle'),
      translate('nodes:itemWizard.propertiesFailedBody'),
    );
  }
}

function askToRetryPhotos(result: PhotoCommitResult): Promise<boolean> {
  const missing = result.photos.filter((photo) => photo.source === 'new').length;
  const title =
    missing === 0
      ? translate('nodes:itemWizard.photosOrderFailedTitle')
      : translate('nodes:itemWizard.photosNotSentTitle', { count: missing });

  return new Promise((resolve) => {
    Alert.alert(
      title,
      getApiErrorMessage(result.failures[0]?.error),
      [
        {
          text: translate('nodes:itemWizard.continueWithoutPhotos'),
          style: 'cancel',
          onPress: () => resolve(false),
        },
        { text: translate('nodes:itemWizard.retryPhotos'), onPress: () => resolve(true) },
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
  const { t } = useTranslation(['nodes', 'common']);
  const first = current === 0;
  const backLabel = first ? t('nodes:itemWizard.header.close') : t('nodes:itemWizard.header.back');
  const backIcon = first ? 'close' : 'back';

  return (
    <View className="gap-3.5 pt-2">
      {/* No iOS fechar/voltar, a etapa e "Pular" vão para o header nativo do modal. */}
      <NativeHeader
        actions={
          onSkip ? [{ label: t('nodes:itemWizard.header.skip'), onPress: onSkip }] : undefined
        }
        leftAction={{ label: backLabel, icon: backIcon, onPress: onBack }}
        title={t('nodes:itemWizard.header.stepOf', { current: current + 1, total })}
      />
      {hasNativeHeader ? null : (
        <View className="flex-row items-center justify-between">
          <IconButton accessibilityLabel={backLabel} icon={backIcon} onPress={onBack} />
          <Text className="font-sans-bold text-footnote text-muted-foreground">
            {t('nodes:itemWizard.header.stepOf', { current: current + 1, total })}
          </Text>
          <View className="min-w-10 items-end">
            {onSkip ? (
              <Pressable accessibilityRole="button" hitSlop={8} onPress={onSkip}>
                <Text className="font-sans-semibold text-subhead text-primary">
                  {t('nodes:itemWizard.header.skip')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
      <View
        accessibilityLabel={t('nodes:itemWizard.header.stepLabel', { current: current + 1, total })}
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
