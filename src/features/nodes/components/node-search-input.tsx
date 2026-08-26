import { SearchBar } from 'panelui-native';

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
  return (
    <SearchBar
      autoFocus
      accessibilityLabel={accessibilityLabel}
      cancel={onCancel ? 'always' : 'never'}
      cancelLabel="Cancelar"
      clearLabel="Limpar busca"
      debounce={searchDebounceMs}
      icon={<AppIcon color={colors.primary} name="search" size={18} />}
      maxLength={maxSearchLength}
      placeholder={placeholder}
      className="border-[1.5px] bg-card"
      onCancel={onCancel}
      onChangeText={(value) =>
        onSearchChange(value.trim() ? { status: 'typing' } : { status: 'settled', query: '' })
      }
      onDebouncedChange={(value) => onSearchChange({ status: 'settled', query: value.trim() })}
    />
  );
}
