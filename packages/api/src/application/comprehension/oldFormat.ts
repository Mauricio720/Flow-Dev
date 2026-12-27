import type { StoredExperience } from "../database/dao/comprehensionDao";
import type { ComprehensionProfile } from "./comprehensionSource";
import { readableExperience } from "./readableExperience";

const PARTIAL_ORIGIN = "partial";

export function isOldFormat(experience: StoredExperience, profile: Pick<ComprehensionProfile, "steps">) {
  if (!profile.steps) return false;
  const readable = readableExperience(experience);
  return readable !== null && readable.origin !== PARTIAL_ORIGIN && !readable.content.steps;
}
