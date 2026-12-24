import { WorkCodeService } from "../application/services/worktrees/workCodeService";
import type { Database } from "./database/client";
import { stageTaskReader } from "./publicationStageComposition";
import { GitCodeFingerprint } from "./worktrees/gitCodeFingerprint";

export function createWorkCodeService(database: Database) {
  return new WorkCodeService(stageTaskReader(database), new GitCodeFingerprint());
}
