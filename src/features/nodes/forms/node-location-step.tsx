import { ScrollView, Text, TextInput, View } from 'react-native';

import { nodeCreateFormOptions } from '@/features/nodes/forms/node-create-form-options';
import { nodeLocationStepSchema } from '@/features/nodes/schemas/node.schema';
import { FormError, withForm } from '@/shared/components/form';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Button } from '@/shared/components/ui/button';
import { Chip } from '@/shared/components/ui/chip';
import { colors } from '@/shared/design/theme';
import { firstFormError } from '@/shared/lib/form-errors';

const descriptionSuggestions = ['na gaveta de cima', 'na caixa azul', 'atrás da porta'];

export type NodeLocationOption = {
  id: string;
  title: string;
};

export const NodeLocationStep = withForm({
  ...nodeCreateFormOptions,
  props: {
    locations: [] as NodeLocationOption[],
    locationsUnavailable: false,
    serverError: undefined as string | undefined,
    pending: false,
  },
  render: function Render({ form, locations, locationsUnavailable, serverError, pending }) {
    return (
      <form.FormGroup
        name="location"
        validators={{ onDynamic: nodeLocationStepSchema }}
        onGroupSubmit={() => void form.handleSubmit()}>
        {(formGroup) => (
          <form.Subscribe
            selector={(state) =>
              [
                state.values.identification.title,
                state.values.photo.image,
                state.values.location.parentId,
              ] as const
            }>
            {([title, image, selectedParentId]) => {
              const selectedLocationLabel = locations.find(
                (location) => location.id === selectedParentId,
              )?.title;

              return (
                <ScrollView
                  contentContainerClassName="grow px-7 pb-6 pt-6"
                  keyboardShouldPersistTaps="handled">
                  <View className="flex-row items-center gap-3.5">
                    <View className="h-16 w-16 overflow-hidden rounded-xl bg-muted">
                      {image ? (
                        <AppImage
                          accessibilityLabel={`Foto de ${title}`}
                          className="h-full w-full"
                          contentFit="cover"
                          source={image.uri}
                        />
                      ) : (
                        <View className="flex-1 items-center justify-center">
                          <AppIcon color={colors.mutedForeground3} name="camera" size={22} />
                        </View>
                      )}
                    </View>
                    <View className="min-w-0 flex-1 gap-1">
                      <Text
                        className="font-sans-extrabold text-xl text-foreground"
                        numberOfLines={1}>
                        {title}
                      </Text>
                      <Text className="font-sans text-sm text-muted-foreground-3">
                        {image ? 'foto adicionada' : 'sem foto'}
                      </Text>
                    </View>
                  </View>

                  <View className="mt-7 gap-1.5">
                    <Text className="font-sans-extrabold text-[32px] leading-10 text-foreground">
                      Onde ficou guardado?
                    </Text>
                    <Text className="font-sans text-[16px] leading-6 text-muted-foreground-2">
                      Escreva do seu jeito. Só você vai ler.
                    </Text>
                  </View>

                  <View className="mt-5 gap-4">
                    <form.AppField name="location.description">
                      {(field) => {
                        const error = firstFormError(field.state.meta.errors);

                        return (
                          <View className="gap-2">
                            <TextInput
                              accessibilityLabel="Descrição de onde o item ficou guardado"
                              className="min-h-14 border-b-[1.5px] border-primary px-0 py-2 font-sans text-[22px] leading-8 text-foreground"
                              maxLength={2000}
                              multiline
                              placeholder="Ex.: atrás das toalhas"
                              placeholderTextColor={colors.borderStrong}
                              textAlignVertical="top"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChangeText={field.handleChange}
                            />
                            {error ? (
                              <Text className="font-sans-medium text-[13px] text-destructive">
                                {error}
                              </Text>
                            ) : null}
                          </View>
                        );
                      }}
                    </form.AppField>

                    <View className="flex-row flex-wrap gap-2">
                      {descriptionSuggestions.map((suggestion) => (
                        <Chip
                          label={suggestion}
                          key={suggestion}
                          size="md"
                          onPress={() => form.setFieldValue('location.description', suggestion)}
                        />
                      ))}
                    </View>
                  </View>

                  <View className="mt-7 gap-3">
                    <Text className="font-sans-bold text-sm text-muted-foreground">
                      Em qual espaço?
                    </Text>

                    {locationsUnavailable ? (
                      <View className="rounded-lg bg-muted px-4 py-3">
                        <Text className="font-sans text-[13px] leading-5 text-muted-foreground-2">
                          Não foi possível carregar outros espaços. O item ainda pode ser salvo no
                          local em que você iniciou o cadastro.
                        </Text>
                      </View>
                    ) : (
                      <>
                        {selectedLocationLabel ? (
                          <View className="self-start rounded-full bg-primary px-4 py-3">
                            <Text className="font-sans-bold text-sm text-white">
                              {selectedLocationLabel}
                            </Text>
                          </View>
                        ) : null}
                        <View className="flex-row flex-wrap gap-2">
                          {locations
                            .filter((location) => location.id !== selectedParentId)
                            .map((location) => (
                              <Chip
                                label={location.title}
                                key={location.id}
                                size="md"
                                onPress={() => form.setFieldValue('location.parentId', location.id)}
                              />
                            ))}
                        </View>
                      </>
                    )}
                  </View>

                  <FormError message={serverError} />

                  <Button
                    className="mt-auto"
                    disabled={!selectedParentId}
                    label="Salvar item"
                    pending={pending}
                    onPress={() => void formGroup.handleSubmit()}
                  />
                </ScrollView>
              );
            }}
          </form.Subscribe>
        )}
      </form.FormGroup>
    );
  },
});
