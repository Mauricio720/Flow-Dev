import type { TaskDao } from "../../database/dao/taskDao";
import type { MapTarget } from "./mapTargetContracts";
import { assertPublishableTargets } from "./publicationTargetRules";

export class MapTargetGuard {
  constructor(private readonly tasks: Pick<TaskDao, "mapSnapshot">) {}

  async assertPublishable(input: { projectId: string; requiresMapTarget: boolean; targets: MapTarget[] }) {
    const snapshot = await this.tasks.mapSnapshot(input.projectId);
    assertPublishableTargets({ snapshot, requiresMapTarget: input.requiresMapTarget, targets: input.targets });
  }
}
