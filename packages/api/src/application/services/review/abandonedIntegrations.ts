import type { BaseIntegrationDao } from "../../database/dao/baseIntegrationDao";
import type { WorkBaseResolution } from "../worktrees/workBaseResolution";

const INTERRUPTED_INTEGRATION = "A integração foi interrompida.";

export class AbandonedIntegrations {
  constructor(private readonly deps: { integrations: Pick<BaseIntegrationDao, "listAbandonedForHost">; resolution: Pick<WorkBaseResolution, "restore">; hostId: string }) {}

  async run() {
    for (const abandoned of await this.deps.integrations.listAbandonedForHost(this.deps.hostId)) {
      await this.deps.resolution.restore({ ...abandoned, failure: abandoned.failure ?? INTERRUPTED_INTEGRATION });
    }
  }
}
