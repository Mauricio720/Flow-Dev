import type { AgentChoice } from "../application/agents/agentTypes";
import type { MapChatClaim, MapChatWorkerDao } from "../application/database/dao/mapChatWorkerDao";
import type { AgentSettingsService } from "../application/services/projects/agentSettingsService";
import type { MapChangeService } from "../application/services/application-map/mapChangeService";
import type { LocalMapAgentGateway } from "../infra/application-map/localMapAgentGateway";
import { mapRequestFailure } from "../application/application-map/mapErrors";
import { logMapChatRequest } from "./mapChatWorkerEvents";

const POLL_MS = 2_000;
const HEARTBEAT_MS = 5_000;
const RETRY_LIMIT = 2;
type Run = { claim: MapChatClaim; started: number; choice?: AgentChoice };

export class MapChatWorker {
  constructor(private readonly deps: { claims: MapChatWorkerDao; gateway: LocalMapAgentGateway; changes: MapChangeService; agents: Pick<AgentSettingsService, "resolve">; hostId: string; pollMs?: number; now?: () => number }) {}

  async tick(shutdown?: AbortSignal) {
    const claim = await this.deps.claims.claim(this.deps.hostId);
    if (claim) await this.runClaim(claim, shutdown);
  }

  async run(signal: AbortSignal) {
    while (!signal.aborted) {
      await this.tick(signal).catch(() => console.error(JSON.stringify({ event: "application_map_loop_error" })));
      if (!signal.aborted) await delay(this.deps.pollMs ?? POLL_MS, signal);
    }
  }

  private async runClaim(claim: MapChatClaim, shutdown?: AbortSignal) {
    const controller = new AbortController();
    const signal = shutdown ? AbortSignal.any([shutdown, controller.signal]) : controller.signal;
    const heartbeat = setInterval(() => { void this.heartbeat(claim, controller).catch(() => controller.abort()); }, this.depsHeartbeatMs());
    const run: Run = { claim, started: (this.deps.now ?? Date.now)() };
    try { await this.work(run, signal); }
    catch (error) { await this.fail(run, error); }
    finally { clearInterval(heartbeat); }
  }

  private async work(run: Run, signal: AbortSignal) {
    const { claim, started } = run;
    const agent = await this.deps.agents.resolve(claim.projectId, "system_design");
    run.choice = agent.choice;
    await this.deps.claims.assign(claim, agent.choice);
    if (!agent.available) throw new Error("model_unavailable");
    const result = await this.deps.gateway.run(claim, agent.choice, signal);
    if (signal.aborted) throw new Error("interrupted");
    let summary = { applied: 0, refused: {} as Record<string, number> };
    const saved = await this.deps.changes.apply({ claim, references: result.references, output: result.output, choice: agent.choice, onResult: (value) => { summary = value; } });
    logMapChatRequest(claim, { status: saved, durationMs: elapsed(this.deps.now ?? Date.now, started), received: result.output.operations.length, contextBytes: result.contextBytes, choice: agent.choice, ...summary });
  }

  private async fail({ claim, started, choice }: Run, error: unknown) {
    const reason = mapRequestFailure(error);
    const retry = ["provider_failed", "interrupted"].includes(reason) && claim.attempts < RETRY_LIMIT;
    if (retry) await this.deps.claims.requeue(claim);
    else await this.deps.claims.fail(claim, reason);
    logMapChatRequest(claim, { status: retry ? "requeued" : "failed", durationMs: elapsed(this.deps.now ?? Date.now, started), received: 0, reason, choice });
  }

  private async heartbeat(claim: MapChatClaim, controller: AbortController) { if (!await this.deps.claims.heartbeat(claim)) controller.abort(); }
  private depsHeartbeatMs() { return HEARTBEAT_MS; }
}

function elapsed(now: () => number, started: number) { return Math.max(0, now() - started); }
function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => { clearTimeout(timer); signal.removeEventListener("abort", done); resolve(); };
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}
