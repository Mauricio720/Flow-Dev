import type { StoredKnowledge } from "../database/dao/comprehensionWorkerDao";
import type { ComprehensionProfile } from "./comprehensionSource";

export function reusableReading(knowledge: StoredKnowledge | null, { steps, roles }: Pick<ComprehensionProfile, "steps" | "roles">) {
  if (!knowledge || !steps) return knowledge;
  const current = new Set(roles.map(({ id }) => id));
  const read = new Set(knowledge.roles);
  return read.size === current.size && [...current].every((id) => read.has(id)) ? knowledge : null;
}
