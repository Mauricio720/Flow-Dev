export type MapAppliedChange = { revision: number; action: "created" | "updated" | "removed" | "restored"; itemKind: "entity" | "connection"; itemId: string; label: string };
export type MapRefusedChange = { label: string; reason: string };

export type MapWriteSummary = { applied: number; refused: Record<string, number> };
