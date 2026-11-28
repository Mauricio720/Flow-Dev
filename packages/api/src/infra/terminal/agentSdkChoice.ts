import type { EffortLevel, Query } from "@anthropic-ai/claude-agent-sdk";
import type { AppliedChoice } from "../../application/terminal/agentSessionRuntime";

type Current = { model: string | undefined; effort: string | undefined };

export class AgentSdkChoice {
  private current: Current;

  constructor(initial: Current) {
    this.current = { ...initial };
  }

  async apply(query: Query | null, choice: AppliedChoice): Promise<boolean> {
    if (choice.model === this.current.model && choice.effort === this.current.effort) return false;
    if (!query) throw new Error("A sessão do Claude Code ainda não começou");
    if (choice.model !== this.current.model) await query.setModel(choice.model);
    if (choice.effort !== this.current.effort) await query.applyFlagSettings({ effortLevel: choice.effort as EffortLevel });
    this.current = { ...choice };
    return true;
  }
}
