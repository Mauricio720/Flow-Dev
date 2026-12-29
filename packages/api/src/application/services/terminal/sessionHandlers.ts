import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { RuntimeExit, RuntimeHandlers } from "../../terminal/agentSessionRuntime";
import { errorFields, type SessionLog } from "./sessionLog";
import type { SessionPermissions } from "./sessionPermissions";
import type { SessionRecorder } from "./sessionRecorder";
import { SerialQueue } from "./sessionSerialQueue";
import type { SessionTokenUsage } from "./sessionTokenUsage";
import { SessionTurnEnd, type TurnEndDeps } from "./sessionTurnEnd";

export type SessionExitHandler = (session: TerminalSessionRecord, outcome: RuntimeExit) => Promise<void>;
export type HandlerFactoryDeps = { recorder: SessionRecorder; permissions: SessionPermissions; onExit: SessionExitHandler; onAgentVersion?: (sessionId: string, version: string) => Promise<void>; tokens?: Pick<SessionTokenUsage, "recorderFor">; preparation?: TurnEndDeps["preparation"]; log: SessionLog };

export class SessionHandlerFactory {
  private readonly queues = new Map<string, SerialQueue>();

  constructor(private readonly deps: HandlerFactoryDeps) {}

  handlersFor(session: TerminalSessionRecord, onExit: SessionExitHandler = this.deps.onExit): RuntimeHandlers {
    const queue = this.queueOf(session.id);
    const turnEnd = new SessionTurnEnd({ session, queue, preparation: this.deps.preparation, record: (payload) => this.deps.recorder.hook(session.id, payload) });
    const recordTokens = this.deps.tokens?.recorderFor(session.id);
    return {
      onAgentInfo: ({ version }) => { if (version) queue.enqueue(() => this.deps.onAgentVersion?.(session.id, version) ?? Promise.resolve()); },
      onTokenUsage: recordTokens ? (totals) => queue.enqueue(() => recordTokens(totals)) : undefined,
      onAssistantText: (text) => queue.enqueue(() => this.deps.recorder.text(session.id, text)),
      onHook: (payload) => turnEnd.hook(payload),
      onPermission: async (request) => {
        turnEnd.arrived();
        await queue.flush();
        return this.deps.permissions.handle(session, request);
      },
      onExit: (outcome) => {
        turnEnd.arrived();
        queue.enqueue(() => this.exit(onExit, session, outcome));
      },
    };
  }

  async flush() {
    await Promise.all([...this.queues.values()].map((queue) => queue.flush()));
  }

  private queueOf(sessionId: string) {
    const existing = this.queues.get(sessionId);
    if (existing) return existing;
    const created = new SerialQueue();
    this.queues.set(sessionId, created);
    return created;
  }

  private async exit(onExit: SessionExitHandler, session: TerminalSessionRecord, outcome: RuntimeExit) {
    try {
      await onExit(session, outcome);
    } catch (error) {
      this.deps.log.error("exit_failed", { sessionId: session.id, kind: outcome.kind, ...errorFields(error) });
    }
  }
}
