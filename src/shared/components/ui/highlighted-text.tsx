import { Text, type TextProps } from 'react-native';

type HighlightedTextProps = TextProps & {
  text: string;
  /** Trecho a destacar; a comparação ignora maiúsculas. */
  highlight?: string;
  highlightClassName?: string;
};

/** Texto com o termo buscado marcado, como nos resultados da busca. */
export function HighlightedText({
  text,
  highlight,
  highlightClassName = 'rounded-xs bg-tint-teal',
  ...props
}: HighlightedTextProps) {
  const [before, match, after] = splitHighlight(text, highlight);

  return (
    <Text {...props}>
      {before}
      {match ? <Text className={highlightClassName}>{match}</Text> : null}
      {after}
    </Text>
  );
}

export function splitHighlight(text: string, highlight?: string): [string, string, string] {
  const query = highlight?.trim();
  if (!query) {
    return [text, '', ''];
  }
  const index = text.toLocaleLowerCase('pt-BR').indexOf(query.toLocaleLowerCase('pt-BR'));
  if (index < 0) {
    return [text, '', ''];
  }
  return [
    text.slice(0, index),
    text.slice(index, index + query.length),
    text.slice(index + query.length),
  ];
}
