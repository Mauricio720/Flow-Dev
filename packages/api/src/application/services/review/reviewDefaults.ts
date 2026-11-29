import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import { DEFAULT_SESSION_CHOICE } from "../../terminal/sessionAgentCatalog";
import { fixDefaults, type FixChoices } from "./reviewFixChoices";

export function reviewDefaults(latest: Pick<ReviewCycleRecord, "reviewer" | "executor"> | null, latestFixes?: FixChoices | null) {
  const fixes = latestFixes ?? fixDefaults({ lastCycle: latest });
  return { reviewer: latest?.reviewer ?? DEFAULT_SESSION_CHOICE, fixes };
}
