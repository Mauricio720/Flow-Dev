import type { DirectExecutionFinishDao } from "../../database/dao/directExecutionFinishDao";
import type { SessionControlDao } from "../../terminal/sessionInteractionPorts";
import type { SessionLog } from "./sessionLog";
import type { TickStep } from "./sessionTickStep";

export type DirectExecutionFinishDeps = { finished: DirectExecutionFinishDao; controls: Pick<SessionControlDao, "requestEnd">; hostId: string; now: () => Date; log: Pick<SessionLog, "info"> };

export class DirectExecutionFinishStep implements TickStep {
  readonly name = "direct_execution_finish";

  constructor(private readonly deps: DirectExecutionFinishDeps) {}

  async run() {
    for (const sessionId of await this.deps.finished.finishedSessionIds(this.deps.hostId)) {
      if (await this.deps.controls.requestEnd(sessionId, this.deps.now())) this.deps.log.info("direct_execution.finished", { sessionId });
    }
  }
}
