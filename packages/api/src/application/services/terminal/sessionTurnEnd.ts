import type { HookPayload } from "../../terminal/agentSessionRuntime";
import type { DocumentPreparation, PreparedSession } from "./documentPreparation";
import { hasBackgroundWork } from "./hookBackgroundWork";
import type { SerialQueue } from "./sessionSerialQueue";

export type TurnEndDeps = {
  session: PreparedSession;
  queue: SerialQueue;
  preparation?: Pick<DocumentPreparation, "begin" | "finished">;
  record: (payload: HookPayload) => Promise<void>;
};

const TURN_END_HOOK = "Stop";

export class SessionTurnEnd {
  private arrivals = 0;
  private finishHeld: (() => void) | null = null;

  constructor(private readonly deps: TurnEndDeps) {}

  arrived() {
    this.arrivals += 1;
    this.finishHeld?.();
  }

  hook(payload: HookPayload) {
    this.arrived();
    const arrival = this.arrivals;
    const endsTurn = payload.hook_event_name === TURN_END_HOOK && !hasBackgroundWork(payload);
    this.deps.queue.enqueue(() => endsTurn ? this.end(payload, arrival) : this.deps.record(payload));
  }

  private async end(payload: HookPayload, arrival: number) {
    const { preparation, session, record } = this.deps;
    const pending = await preparation?.begin(session);
    if (!preparation || !pending || arrival !== this.arrivals) return record(payload);
    this.hold(payload, preparation);
  }

  private hold(payload: HookPayload, preparation: NonNullable<TurnEndDeps["preparation"]>) {
    const abort = new AbortController();
    const finish = () => {
      if (abort.signal.aborted) return;
      abort.abort();
      this.finishHeld = null;
      this.deps.queue.enqueue(() => this.deps.record(payload));
    };
    this.finishHeld = finish;
    void preparation.finished(this.deps.session, abort.signal).then(finish, finish);
  }
}
