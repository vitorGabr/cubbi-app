export function sortedCopy<T>(items: readonly T[], compare?: (left: T, right: T) => number): T[] {
  const copy = [...items];
  copy.sort(compare);
  return copy;
}
