import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import type { SessionLog } from "../../application/services/terminal/sessionLog";
import { errorFields } from "../../application/services/terminal/sessionLog";
import { isHeavyCommand } from "../../application/terminal/heavyCommand";
import { releaseSlot, waitForSlot, type SlotPool } from "../machine/heavySlots";

export type HeavyCommandGateDeps = { pool: SlotPool; sessionId: string; log: SessionLog; pollMs?: number };

export class HeavyCommandGate {
  private readonly held = new Set<string>();
  private readonly background = new Map<string, string>();
  private readonly closed = new AbortController();

  constructor(private readonly deps: HeavyCommandGateDeps) {}

  async enter(toolUseId: string, input: unknown, signal: AbortSignal) {
    const command = (input as { command?: unknown } | null)?.command;
    if (typeof command !== "string" || !isHeavyCommand(command) || this.held.has(toolUseId)) return;
    const { pool, sessionId, log, pollMs } = this.deps;
    const wait = { pool, token: this.tokenOf(toolUseId), pollMs, signal: AbortSignal.any([signal, this.closed.signal]), onWait: () => log.info("heavy_command_waiting", { sessionId }) };
    const outcome = await waitForSlot(wait).catch((error: unknown) => {
      log.error("heavy_command_queue_failed", { sessionId, ...errorFields(error) });
      return "gave_up" as const;
    });
    if (outcome !== "taken") return;
    this.held.add(toolUseId);
    if (this.closed.signal.aborted) await this.leave(toolUseId);
  }

  async leave(toolUseId: string) {
    if (this.held.delete(toolUseId)) await releaseSlot(this.deps.pool, this.tokenOf(toolUseId));
  }

  async finish(toolUseId: string, response: unknown) {
    const taskId = (response as { backgroundTaskId?: unknown } | null)?.backgroundTaskId;
    if (typeof taskId === "string" && this.held.has(toolUseId)) this.background.set(taskId, toolUseId);
    else await this.leave(toolUseId);
  }

  observe(message: SDKMessage) {
    if (message.type !== "system" || message.subtype !== "task_notification") return;
    const toolUseId = this.background.get(message.task_id);
    this.background.delete(message.task_id);
    if (toolUseId) void this.leave(toolUseId);
  }

  async leaveForeground() {
    const running = new Set(this.background.values());
    await this.leaveEach([...this.held].filter((toolUseId) => !running.has(toolUseId)));
  }

  async leaveAll() {
    this.background.clear();
    await this.leaveEach([...this.held]);
  }

  async close() {
    this.closed.abort();
    await this.leaveAll();
  }

  private async leaveEach(toolUseIds: string[]) {
    await Promise.all(toolUseIds.map((toolUseId) => this.leave(toolUseId)));
  }

  private tokenOf(toolUseId: string) {
    return `${this.deps.sessionId}:${toolUseId}`;
  }
}
