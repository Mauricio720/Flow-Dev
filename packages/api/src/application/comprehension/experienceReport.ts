import type { UnreadReference } from "./comprehensionSource";

export type EvidenceLocation = { path: string; start: number; end: number };
export type UncoveredSection = { path: string; heading: string; start: number; end: number };
export type ExperienceReport = { requiredUnits: number; discardedUnits: number; missingRoles: string[]; uncovered: UncoveredSection[]; unread: UnreadReference[]; locations: Record<string, EvidenceLocation[]> };
