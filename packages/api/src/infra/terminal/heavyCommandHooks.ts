import type { CanUseTool, HookCallback, Options } from "@anthropic-ai/claude-agent-sdk";
import { hasBackgroundWork } from "../../application/services/terminal/hookBackgroundWork";
import type { HeavyCommandGate } from "./heavyCommandGate";

const COMMAND_TOOL = "Bash";
const QUEUE_HOOK_TIMEOUT_SECONDS = 35 * 60;
type ToolPayload = { tool_use_id: string; tool_input: unknown; tool_response?: unknown };

export function withHeavyCommandHooks(hooks: NonNullable<Options["hooks"]>, gate: HeavyCommandGate): Options["hooks"] {
  const enter = callback((payload, signal) => gate.enter(payload.tool_use_id, payload.tool_input, signal));
  const finish = callback((payload) => gate.finish(payload.tool_use_id, payload.tool_response));
  const stop = callback((payload) => (hasBackgroundWork(payload as unknown as Record<string, unknown>) ? gate.leaveForeground() : gate.leaveAll()));
  return {
    ...hooks,
    PreToolUse: [...(hooks.PreToolUse ?? []), { matcher: COMMAND_TOOL, hooks: [enter], timeout: QUEUE_HOOK_TIMEOUT_SECONDS }],
    PostToolUse: [...(hooks.PostToolUse ?? []), { matcher: COMMAND_TOOL, hooks: [finish] }],
    PostToolUseFailure: [...(hooks.PostToolUseFailure ?? []), { matcher: COMMAND_TOOL, hooks: [finish] }],
    Stop: [...(hooks.Stop ?? []), { hooks: [stop] }],
  };
}

export function withoutSlotWhileAsking(ask: CanUseTool, gate: HeavyCommandGate): CanUseTool {
  return async (toolName, input, options) => {
    if (toolName !== COMMAND_TOOL) return ask(toolName, input, options);
    await gate.leave(options.toolUseID);
    const decision = await ask(toolName, input, options);
    if (decision?.behavior === "allow") await gate.enter(options.toolUseID, decision.updatedInput ?? input, options.signal);
    return decision;
  };
}

function callback(run: (payload: ToolPayload, signal: AbortSignal) => Promise<void>): HookCallback {
  return async (input, _toolUseId, { signal }) => {
    await run(input as unknown as ToolPayload, signal);
    return {};
  };
}
