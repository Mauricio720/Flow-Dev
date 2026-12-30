import type { BaseIntegrationRecord } from "../../database/dao/baseIntegrationDao";
import type { WorkBaseService } from "../worktrees/workBaseService";

export class PublicationBaseCheck {
  constructor(private readonly base: Pick<WorkBaseService, "check">) {}

  check(input: { taskId: string; projectId: string; actorId: string; baseBranch: string }): Promise<BaseIntegrationRecord | null> {
    return this.base.check({ ...input, moment: "publication", actorId: input.actorId });
  }
}
