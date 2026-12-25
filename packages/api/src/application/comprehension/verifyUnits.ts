import type { Unit } from "./experienceContent";
import type { SourceFile } from "./comprehensionSource";
import { locateExcerpt } from "./locateExcerpt";

const EVIDENCE_BASES = new Set(["explicit", "interpretation", "inference"]);
const MAX_DISCARDED_RATIO = 0.2;

type VerifiableUnit = Pick<Unit, "id" | "basis" | "evidence"> & { kind?: string };

export function verifyUnits<T extends VerifiableUnit>(units: T[], files: SourceFile[]) {
  const requiredUnits = units.filter((unit) => EVIDENCE_BASES.has(unit.basis)).length;
  const locations: Record<string, { path: string; start: number; end: number }[]> = {};
  const accepted = units.filter((unit) => {
    if (!EVIDENCE_BASES.has(unit.basis)) return true;
    const found = unit.evidence.map((evidence) => {
      const file = files.find((candidate) => candidate.path === evidence.path);
      return file ? locateExcerpt(file, evidence.excerpt) : null;
    });
    if (found.some((location) => location === null)) return false;
    locations[unit.id] = found.filter((location): location is NonNullable<typeof location> => location !== null && location.start !== undefined && location.end !== undefined);
    return found.length > 0;
  });
  const discardedUnits = requiredUnits - accepted.filter((unit) => EVIDENCE_BASES.has(unit.basis)).length;
  if (requiredUnits > 0 && discardedUnits / requiredUnits > MAX_DISCARDED_RATIO) return { kind: "low_fidelity" as const, requiredUnits, discardedUnits };
  return { kind: "accepted" as const, units: accepted, requiredUnits, discardedUnits, locations };
}
