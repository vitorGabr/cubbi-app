import { SearchBar } from 'panelui-native/components/search-bar';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

/**
 * A Plus Jakarta Sans tem ascendente e descendente generosos, e num campo de
 * altura fixa o Android soma isso como padding — o placeholder nasce com um
 * respiro em cima que parece leading. Não é: o `Input` do PanelUI não define
 * `line-height` nenhum (usa `text-[16px]`, um comprimento, justamente para
 * evitá-lo). É a métrica da fonte, e estas duas linhas a desligam.
 */
const singleLineText = { includeFontPadding: false, textAlignVertical: 'center' } as const;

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
      style={singleLineText}
      onCancel={onCancel}
      onChangeText={(value) =>
        onSearchChange(value.trim() ? { status: 'typing' } : { status: 'settled', query: '' })
      }
      onDebouncedChange={(value) => onSearchChange({ status: 'settled', query: value.trim() })}
    />
  );
}
