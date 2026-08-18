import { Pressable, Text, TextInput, View } from 'react-native';

import { useAppForm } from '@/shared/components/form';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

const searchDebounceMs = 300;
const maxSearchLength = 200;

type NodeSearchInputProps = {
  accessibilityLabel: string;
  placeholder?: string;
  onCancel?: () => void;
  onSearchChange: (state: NodeSearchState) => void;
};

export type NodeSearchState = { status: 'typing' } | { status: 'settled'; query: string };

export function NodeSearchInput({
  accessibilityLabel,
  placeholder = 'Buscar item ou local…',
  onCancel,
  onSearchChange,
}: NodeSearchInputProps) {
  const form = useAppForm({
    defaultValues: {
      query: '',
    },
  });

  return (
    <View className="flex-row items-center gap-3">
      <form.AppField
        name="query"
        listeners={{
          onChangeDebounceMs: searchDebounceMs,
          onChange: ({ value: nextValue }) =>
            onSearchChange({ status: 'settled', query: nextValue.trim() }),
        }}>
        {(field) => (
          <View className="min-w-0 flex-1 flex-row items-center gap-2.5 rounded-md border-[1.5px] border-primary bg-white px-4 py-3.5">
            <AppIcon color={colors.primary} name="search" size={18} />
            <TextInput
              autoFocus
              accessibilityLabel={accessibilityLabel}
              className="min-w-0 flex-1 p-0 font-sans-semibold text-base ios:leading-0 text-foreground"
              maxLength={maxSearchLength}
              placeholder={placeholder}
              placeholderTextColor={colors.mutedForeground3}
              returnKeyType="search"
              value={field.state.value}
              onChangeText={(nextValue) => {
                field.handleChange(nextValue);
                onSearchChange(
                  nextValue.trim() ? { status: 'typing' } : { status: 'settled', query: '' },
                );
              }}
              onSubmitEditing={() =>
                onSearchChange({ status: 'settled', query: field.state.value.trim() })
              }
            />
            {field.state.value.length > 0 ? (
              <Pressable
                accessibilityLabel="Limpar busca"
                accessibilityRole="button"
                className="h-6 w-6 items-center justify-center rounded-full bg-background active:opacity-60"
                hitSlop={8}
                onPress={() => {
                  field.handleChange('');
                  onSearchChange({ status: 'settled', query: '' });
                }}>
                <AppIcon color={colors.mutedForeground2} name="close" size={14} />
              </Pressable>
            ) : null}
          </View>
        )}
      </form.AppField>

      {onCancel ? (
        <Pressable
          accessibilityLabel="Cancelar busca"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onCancel}>
          <Text className="font-sans-semibold text-[15px] text-primary">Cancelar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
