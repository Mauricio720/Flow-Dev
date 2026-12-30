import { query, type Query } from "@anthropic-ai/claude-agent-sdk";
import type { AppliedChoice, RuntimeExit, RuntimeHandle } from "../../application/terminal/agentSessionRuntime";
import { errorFields } from "../../application/services/terminal/sessionLog";
import { UserMessageQueue } from "./agentSdkMessageStream";
import type { AgentSdkDeps, AgentSdkSetup } from "./agentSdkSessionTypes";
import { buildToolControls } from "./agentSdkToolControls";
import { agentSdkExit } from "./agentSdkExit";
import { AgentSdkChoice } from "./agentSdkChoice";
import { AgentSdkObserver } from "./agentSdkObserver";
import { assistantErrorExit, assistantTextOf, initSessionId } from "./agentSdkMessages";
import { buildQueryOptions } from "./agentSdkQueryOptions";
import { StderrTail } from "./agentSdkStderrTail";
import { sessionEndHook, sessionStartHook } from "./syntheticHooks";

export class AgentSdkSession implements RuntimeHandle {
  private readonly queue = new UserMessageQueue();
  private current: Query | null = null;
  private claudeSessionId: string | null = null;
  private closing = false;
  private exited = false;
  private spoke = false;
  private readonly observer = new AgentSdkObserver(() => this.setup.handlers);
  private readonly stderrTail = new StderrTail();
  private readonly finished: Promise<void>;
  private readonly choice: AgentSdkChoice;
  private readonly controls: ReturnType<typeof buildToolControls>;
  readonly applyChoice = (choice: AppliedChoice) => this.choice.apply(this.current, choice);

  constructor(private readonly setup: AgentSdkSetup, private readonly deps: AgentSdkDeps) {
    this.choice = new AgentSdkChoice({ model: setup.model, effort: setup.effort });
    this.controls = buildToolControls({ sessionId: setup.sessionId, handlers: setup.handlers, log: deps.log, heavySlots: deps.heavySlots });
    this.queue.push(setup.firstMessage);
    this.finished = this.run().finally(() => this.controls.gate?.close());
  }

  push(text: string) {
    this.queue.push(text);
  }

  async interrupt() {
    await this.current?.interrupt();
    await this.controls.gate?.leaveForeground();
  }

  async close() {
    this.closing = true;
    this.queue.close();
    this.current?.close();
    await this.finished;
  }

  async abandon() {
    this.exited = true;
    await this.close();
  }

  private async run() {
    try {
      const claudePath = await this.deps.locate();
      if (!claudePath) throw new Error("Claude Code não encontrado no PATH");
      const options = buildQueryOptions({ cwd: this.setup.cwd, contextDir: this.setup.contextDir, permissionMode: this.setup.permissionMode, claudePath, env: this.deps.env, ...this.controls.options, resumeId: this.setup.resumeId, model: this.setup.model, effort: this.setup.effort, credentialHome: this.setup.credentialHome, stderr: (data) => this.stderrTail.remember(data) });
      this.current = query({ prompt: this.queue, options });
      for await (const message of this.current) this.handle(message);
      this.finish(this.closing ? { kind: "ended" } : { kind: "crashed", detail: "O Claude Code encerrou sem pedido" });
    } catch (error) {
      this.deps.log.error("sdk_error", { sessionId: this.setup.sessionId, ...errorFields(error) });
      this.finish(agentSdkExit({ error, closing: this.closing, started: this.claudeSessionId !== null, stderr: this.stderrTail.text() }));
    }
  }

  private handle(message: Parameters<typeof initSessionId>[0]) {
    const id = initSessionId(message);
    this.observer.observe(message);
    this.controls.gate?.observe(message);
    if (id && this.claudeSessionId === null) this.announceStart(id);
    const exit = assistantErrorExit(message, this.spoke);
    const text = exit?.kind === "failed" ? null : assistantTextOf(message);
    this.spoke ||= text !== null;
    if (text !== null) this.setup.handlers.onAssistantText(text);
    if (exit) this.stop(exit);
  }

  private stop(exit: RuntimeExit) {
    this.finish(exit);
    void this.close();
  }

  private announceStart(claudeSessionId: string) {
    this.claudeSessionId = claudeSessionId;
    this.setup.handlers.onHook(sessionStartHook({ claudeSessionId, cwd: this.setup.cwd, source: this.setup.resumeId ? "resume" : "startup" }));
  }

  private finish(outcome: RuntimeExit) {
    if (this.exited) return;
    this.exited = true;
    if (outcome.kind === "ended" && this.claudeSessionId) this.setup.handlers.onHook(sessionEndHook(this.claudeSessionId));
    this.setup.handlers.onExit(outcome);
  }
}
