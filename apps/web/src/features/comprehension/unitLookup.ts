export function unitsOf<T>(unitsById: Map<string, T>, ids: string[]): T[] {
  return [...new Set(ids)].flatMap((id) => unitsById.get(id) ?? []);
}
