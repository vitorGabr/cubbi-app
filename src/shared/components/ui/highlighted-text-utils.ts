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
