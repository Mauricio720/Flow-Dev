import type { PlanRunDao, PlanRunRecord } from "../../database/dao/planRunDao";
import type { PlanRunWorkerDao } from "../../database/dao/planRunWorkerDao";
import type { SessionControlDao } from "../../terminal/sessionInteractionPorts";
import type { TickStep } from "../terminal/sessionTickStep";
import type { PlanLog } from "../tasks-set/planLog";
import { buildPlanView } from "../tasks-set/planView";
import type { PlanItemView } from "../tasks-set/planView";
import type { GuardedRun, PlanRunGuards } from "./planRunGuards";
import { PlanRunCompleter } from "./planRunCompleter";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import type { PlanRunPauser } from "./planRunPauser";
import { decidePlanRun } from "./planRunSelection";
import type { PlanRunDecision } from "./planRunSelection";
import type { PlanRunStepStart } from "./planRunStepStart";
import type { PlanRunContinuation } from "./planRunContinuation";
import { continuedDecision } from "./planRunContinuedDecision";
import type { CurrentSession } from "./planRunSelection";

export type PlanRunStepDeps = { worker: PlanRunWorkerDao; runs: Pick<PlanRunDao, "transition">; guards: Pick<PlanRunGuards, "check">; starter: Pick<PlanRunStepStart, "start">; pauser: Pick<PlanRunPauser, "pause">; captureStop: (sessionId: string) => Promise<void>; controls: Pick<SessionControlDao, "requestEnd">; now: () => Date; hostId: string; log: PlanLog; notifications?: WorkNotificationRecorder; continuation: Pick<PlanRunContinuation, "continueSession"> };
type Evaluation = { guarded: GuardedRun; items: PlanItemView[]; decision: PlanRunDecision; current: CurrentSession | null };

const FIRST_POSITION = 1;
const DONE_ITEM: PlanItemView["state"] = "done";

export class PlanRunStep implements TickStep {
  readonly name = "plan_run";

  private readonly completer: PlanRunCompleter;

  constructor(private readonly deps: PlanRunStepDeps) {
    this.completer = new PlanRunCompleter(deps);
  }

  async run() {
    const runs = await this.deps.worker.listRunningForHost(this.deps.hostId);
    for (const run of runs) await this.advance(run);
  }

  private async advance(run: PlanRunRecord) {
    const first = await this.evaluate(run);
    if (!first) return;
    const settled = first.decision.kind === "pause" && run.currentSessionId ? await this.recaptured(run, run.currentSessionId) : first;
    if (settled) await this.apply(run, settled);
  }

  private async recaptured(run: PlanRunRecord, sessionId: string) {
    await this.deps.captureStop(sessionId);
    return this.evaluate(run);
  }

  private async evaluate(run: PlanRunRecord): Promise<Evaluation | null> {
    const guarded = await this.deps.guards.check(run);
    if (!guarded) return null;
    const items = buildPlanView({ plan: guarded.plan, set: guarded.set, canEdit: false, agents: [] }).items;
    const [working, current] = await Promise.all([this.deps.worker.agentWorking(run.taskId), this.current(run)]);
    return { guarded, items, current, decision: decidePlanRun({ items, set: guarded.set, working, current }) };
  }

  private async current(run: PlanRunRecord) {
    if (!run.currentItemId || !run.currentSessionId) return null;
    const session = await this.deps.worker.currentSession(run.currentSessionId);
    return session ? { itemId: run.currentItemId, ...session } : null;
  }

  private async apply(run: PlanRunRecord, input: Evaluation) {
    const { items, guarded } = input;
    const decision = await continuedDecision(this.deps.continuation, { taskId: run.taskId, runId: run.id, sessionId: run.currentSessionId, decision: input.decision, current: input.current, items, set: guarded.set });
    if (decision.kind === "pause") await this.deps.pauser.pause(run, decision);
    if (decision.kind === "complete") await this.completer.complete(run);
    if (decision.kind !== "start") return;
    const doneItems = items.filter((item) => item.state === DONE_ITEM).map((item) => item.id);
    if (doneItems.length > 0) await this.completer.endItemSessions(run.taskId, doneItems);
    const index = items.findIndex((item) => item.id === decision.itemId);
    await this.deps.starter.start(run, { item: items[index]!, position: index + FIRST_POSITION, set: guarded.set });
  }
}
