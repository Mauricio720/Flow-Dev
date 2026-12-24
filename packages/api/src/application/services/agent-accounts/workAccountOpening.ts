import type { AccountFailoverDao } from "../../agent-accounts/accountFailoverDao";
import type { AgentAccountProvider } from "../../agent-accounts/agentAccountTypes";
import type { AccountCandidatePicker } from "./accountCandidatePicker";
import type { AccountCandidateSource } from "./accountCandidateSource";

export type OpeningInput = { taskId: string; agent: AgentAccountProvider; actorId: string; model?: string | null; chosen: string | null };
type Deps = { failover: Pick<AccountFailoverDao, "find">; source: AccountCandidateSource; picker: AccountCandidatePicker; now: () => Date };

export class WorkAccountOpening {
  constructor(private readonly deps: Deps) {}

  async resolve(input: OpeningInput): Promise<string | null> {
    const state = await this.deps.failover.find(input.taskId);
    if (!state?.enabled) return input.chosen;
    const data = await this.deps.source.load({ ownerId: input.actorId, provider: input.agent });
    const now = this.deps.now();
    const chosenReading = data.readings.find((row) => row.provider === input.agent && row.accountId === input.chosen);
    if (!this.deps.picker.isExhausted(chosenReading, now)) return input.chosen;
    const candidate = this.deps.picker.pick({ ...data, provider: input.agent, model: input.model ?? "", current: input.chosen, left: [], now });
    return candidate ? candidate.accountId : input.chosen;
  }
}
