import type { MapMove } from "./mapContract";

export type FigureOverride = { x: number; y: number; layout: number | null };
export type FigureOverrides = Map<string, FigureOverride>;

export function activeOverrides(overrides: FigureOverrides, layout: number) {
  return new Map([...overrides].filter(([, override]) => override.layout === null || layout < override.layout));
}

export function withOverride(overrides: FigureOverrides, { entityId, x, y }: MapMove) {
  return new Map(overrides).set(entityId, { x, y, layout: null });
}

export function savedOverrides(overrides: FigureOverrides, entityIds: string[], layout: number) {
  const next = new Map(overrides);
  for (const id of entityIds) {
    const override = next.get(id);
    if (override) next.set(id, { ...override, layout });
  }
  return next;
}

export function withoutOverrides(overrides: FigureOverrides, entityIds: string[]) {
  return new Map([...overrides].filter(([id]) => !entityIds.includes(id)));
}
