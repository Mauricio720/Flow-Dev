import { ManualTestTriggerStep } from "../application/services/manual-test/manualTestTriggerStep";
import { TaskSetLoader } from "../application/services/tasks-set/taskSetLoader";
import { DrizzleManualTestTriggerDao } from "./database/dao/drizzleManualTestTriggerDao";
import { DrizzleManualTestGuideDao } from "./database/dao/drizzleManualTestGuideDao";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { buildManualTestGuideService } from "./manualTestGuideStepComposition";
import type { WorkerParts } from "./sessionWorkerParts";

export function buildManualTestTriggerStep(parts: WorkerParts) {
  const guides = new DrizzleManualTestGuideDao(parts.database);
  const taskSetReads = new DrizzleTaskSetReadDao(parts.database);
  return new ManualTestTriggerStep({ triggers: new DrizzleManualTestTriggerDao(parts.database), guides, taskSets: new TaskSetLoader(taskSetReads), service: buildManualTestGuideService(parts, guides), hostId: parts.identity.hostId });
}
