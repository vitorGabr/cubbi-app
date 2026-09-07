import { Input } from 'panelui-native/components/input';
import { ScrollView, Text, View } from 'react-native';

import { nodeCreateFormOptions } from '@/features/nodes/forms/node-create-form-options';
import { nodeNameStepSchema } from '@/features/nodes/schemas/node.schema';
import { withForm } from '@/shared/components/form';
import { Button } from '@/shared/components/ui/button';
import { Chip } from '@/shared/components/ui/chip';
import { firstFormError } from '@/shared/lib/form-errors';

const singleLineText = { includeFontPadding: false, textAlignVertical: 'center' } as const;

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
                {(field) => (
                  <Input
                    autoFocus
                    accessibilityLabel="Nome do item"
                    enterKeyHint="next"
                    errorMessage={firstFormError(field.state.meta.errors)}
                    maxLength={200}
                    placeholder="Ex.: passaporte"
                    returnKeyType="next"
                    value={field.state.value}
                    className="h-16 rounded-none border-0 border-b-[1.5px] bg-transparent px-0 font-bold text-[27px]"
                    style={singleLineText}
                    onBlur={field.handleBlur}
                    onChangeText={field.handleChange}
                    onSubmitEditing={() => void formGroup.handleSubmit()}
                  />
                )}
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
