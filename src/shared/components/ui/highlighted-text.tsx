import { Text, type TextProps } from 'react-native';

import { splitHighlight } from '@/shared/components/ui/highlighted-text-utils';

type HighlightedTextProps = TextProps & {
  text: string;

  highlight?: string;
  highlightClassName?: string;
};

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
