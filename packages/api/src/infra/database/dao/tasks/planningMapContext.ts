import type { PlanningClaim } from "../../../../application/database/dao/taskPlanningWorkerDao";
import type { PlanningInput } from "../../../../application/services/tasks/planningContracts";
import { createMapContextService } from "../../../../application/services/map-context/mapContextService";
import { DrizzleMapContextDao } from "../map-context/drizzleMapContextDao";
import type { Database } from "../../client";

export async function planningMapContext(database: Database, claim: Pick<PlanningClaim, "taskId" | "projectId" | "operationId">): Promise<string | null> {
  const service = createMapContextService(new DrizzleMapContextDao(database));
  const version = await service.forTask({ taskId: claim.taskId, projectId: claim.projectId });
  if (!version) return null;
  const content = service.file(version, { missing: "unchecked" });
  await service.recordDelivery({ contextId: version.contextId, operationId: claim.operationId, missingGuides: [] });
  return content;
}
