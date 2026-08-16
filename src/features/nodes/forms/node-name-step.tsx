import { ScrollView, Text, TextInput, View } from 'react-native';

import { nodeCreateFormOptions } from '@/features/nodes/forms/node-create-form-options';
import { nodeNameStepSchema } from '@/features/nodes/schemas/node.schema';
import { withForm } from '@/shared/components/form';
import { Button } from '@/shared/components/ui/button';
import { Chip } from '@/shared/components/ui/chip';
import { colors } from '@/shared/design/theme';
import { firstFormError } from '@/shared/lib/form-errors';

const titleSuggestions = ['Chave reserva', 'Carregador', 'Documentos', 'Pilhas', 'Ferramentas'];

export const NodeNameStep = withForm({
  ...nodeCreateFormOptions,
  props: {
    onContinue: (() => undefined) as () => void,
  },
  render: function Render({ form, onContinue }) {
    return (
      <form.FormGroup
        name="identification"
        validators={{ onDynamic: nodeNameStepSchema }}
        onGroupSubmit={onContinue}>
        {(formGroup) => (
          <ScrollView
            contentContainerClassName="grow px-7 pb-6 pt-10"
            keyboardShouldPersistTaps="handled">
            <View className="gap-2">
              <Text className="font-sans-extrabold text-[34px] leading-10.5 text-foreground">
                O que você quer guardar?
              </Text>
              <Text className="font-sans text-[16px] leading-6 text-muted-foreground-2">
                Um nome curto já basta. Dá pra mudar depois.
              </Text>
            </View>

            <View className="mt-8 gap-5">
              <form.AppField name="identification.title">
                {(field) => {
                  const error = firstFormError(field.state.meta.errors);

                  return (
                    <View className="gap-2">
                      <TextInput
                        autoFocus
                        accessibilityLabel="Nome do item"
                        className="h-16 border-b-[1.5px] border-primary px-0 font-sans-bold text-[27px] text-foreground"
                        enterKeyHint="next"
                        maxLength={200}
                        placeholder="Ex.: passaporte"
                        placeholderTextColor={colors.borderStrong}
                        returnKeyType="next"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChangeText={field.handleChange}
                        onSubmitEditing={() => void formGroup.handleSubmit()}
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
                {titleSuggestions.map((suggestion) => (
                  <Chip
                    label={suggestion}
                    key={suggestion}
                    size="md"
                    onPress={() => form.setFieldValue('identification.title', suggestion)}
                  />
                ))}
              </View>
            </View>

            <View className="mt-auto pt-8">
              <form.Subscribe
                selector={(state) => state.values.identification.title.trim().length > 0}>
                {(hasTitle) => (
                  <Button
                    disabled={!hasTitle}
                    label="Continuar"
                    onPress={() => void formGroup.handleSubmit()}
                  />
                )}
              </form.Subscribe>
            </View>
          </ScrollView>
        )}
      </form.FormGroup>
    );
  },
});
