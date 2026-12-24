import type { ExperienceContent } from "./experienceContent";
import { pruneBlocks } from "./pruneBlocks";
import { sourceSections } from "./sourceSections";
import type { ExperienceReport } from "./experienceReport";
import type { SourceFile, UnreadReference } from "./comprehensionSource";
import { verifyUnits } from "./verifyUnits";

type VerifyInput = { content: ExperienceContent; files: SourceFile[]; unread: UnreadReference[]; roles: string[] };

export function verifyExperience(input: VerifyInput) {
  const verified = verifyUnits(input.content.units, input.files);
  if (verified.kind === "low_fidelity") return verified;
  const blocks = pruneBlocks(input.content.blocks, verified.units);
  if (!verified.units.length || !blocks.length) return { kind: "empty" as const };
  const missingRoles = input.roles.filter((role) => !verified.units.some((unit) => unit.role === role));
  const uncovered = sourceSections(input.files).filter((section) => !hasEvidenceIn(section, verified.locations));
  const report: ExperienceReport = { requiredUnits: verified.requiredUnits, discardedUnits: verified.discardedUnits, missingRoles, uncovered, unread: input.unread, locations: verified.locations };
  return { kind: "accepted" as const, content: { ...input.content, units: verified.units, blocks }, report };
}

function hasEvidenceIn(section: ExperienceReport["uncovered"][number], locations: ExperienceReport["locations"]) {
  return Object.values(locations).some((items) => items.some((location) => location.path === section.path && location.start >= section.start && location.start < section.end));
}
