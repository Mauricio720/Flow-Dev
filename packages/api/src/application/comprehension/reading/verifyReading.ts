import type { SourceFile, UnreadReference } from "../comprehensionSource";
import type { UnitV2 } from "../contract/unit";
import { sourceSections } from "../sourceSections";
import { verifyUnits } from "../verifyUnits";
import type { ExperienceReportV2 } from "../contract/report";
import { forceIsDoubtful } from "./ruleWords";
import { normalizeState } from "./normalizeState";
import { uncoveredRules } from "./uncoveredRules";

type VerifyReadingInput = { units: UnitV2[]; files: SourceFile[]; unread: UnreadReference[]; roles: string[]; reportsState: boolean };
export type ReadingCheck = { kind: "accepted"; units: UnitV2[]; report: ExperienceReportV2 } | { kind: "low_fidelity"; requiredUnits: number; discardedUnits: number } | { kind: "empty" };

export function verifyReading(input: VerifyReadingInput): ReadingCheck {
  const verified = verifyUnits(input.units, input.files);
  if (verified.kind === "low_fidelity") return verified;
  if (!verified.units.length) return { kind: "empty" };
  const units = verified.units.map((unit) => normalizeState(unit, input.reportsState));
  const missingRoles = input.roles.filter((role) => !units.some((unit) => unit.role === role));
  const uncovered = sourceSections(input.files).filter((section) => !hasLocation(section.path, section.start, section.end, verified.locations));
  const report: ExperienceReportV2 = { requiredUnits: verified.requiredUnits, discardedUnits: verified.discardedUnits, missingRoles, uncovered, unread: input.unread, locations: verified.locations, uncoveredRules: uncoveredRules(input.files, verified.locations), doubtfulForce: doubtfulForces(units), discardedModules: [], unansweredQuestions: [] };
  return { kind: "accepted", units, report };
}

function hasLocation(path: string, start: number, end: number, locations: Record<string, { path: string; start: number; end: number }[]>) {
  return Object.values(locations).some((items) => items.some((item) => item.path === path && item.start >= start && item.start < end));
}

function doubtfulForces(units: UnitV2[]) {
  return units.filter((unit) => forceIsDoubtful(unit.force, unit.evidence.map((evidence) => evidence.excerpt).join("\n"))).map((unit) => unit.id);
}
