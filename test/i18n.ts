/** Lists every key of a translation, so languages can be compared. */
export function translationKeys(value: unknown, path = ''): string[] {
  if (typeof value !== 'object' || value === null) {
    return [`${path}:${value === '' ? 'empty' : typeof value}`];
  }
  return Object.entries(value)
    .flatMap(([key, child]) => translationKeys(child, `${path}.${key}`))
    .toSorted();
}
