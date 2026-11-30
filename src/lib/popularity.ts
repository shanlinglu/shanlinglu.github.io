export function displayItems<T>(items: readonly T[], limit: number) {
  return items.slice(0, limit);
}
