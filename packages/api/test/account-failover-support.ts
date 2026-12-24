import { AssignedIssueError } from "../src/application/services/assigned-issues/assignedIssueErrors";
import type { WorkAuthorization } from "../src/application/services/assigned-issues/workAuthorization";
import { AccountFailoverService } from "../src/application/services/agent-accounts/accountFailoverService";
import { DrizzleAccountFailoverDao } from "../src/infra/database/dao/agent-accounts/drizzleAccountFailoverDao";
import { DrizzleTaskAgentAccountDao } from "../src/infra/database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { world } from "./terminal-tracking-support";

type Participants = { ownerId: string; readerId: string };

export function failoverAuthorization({ ownerId, readerId }: Participants) {
  return {
    requireRead: async ({ actorId }: { actorId: string }) => { if (actorId !== ownerId && actorId !== readerId) throw new AssignedIssueError("work_unavailable"); },
    requireOperate: async ({ actorId }: { actorId: string }) => { if (actorId !== ownerId) throw new AssignedIssueError("operator_required"); },
  } as unknown as Pick<WorkAuthorization, "requireRead" | "requireOperate">;
}

export async function failoverServices() {
  const { setup } = await world();
  const failover = new DrizzleAccountFailoverDao(setup.database);
  const service = new AccountFailoverService({ failover, tasks: new DrizzleTaskAgentAccountDao(setup.database), authorization: failoverAuthorization(setup) });
  return { setup, failover, service };
}
