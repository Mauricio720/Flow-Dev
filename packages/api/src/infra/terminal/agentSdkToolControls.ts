import type { CanUseTool, PermissionResult } from "@anthropic-ai/claude-agent-sdk";
import type { SessionLog } from "../../application/services/terminal/sessionLog";
import type { RuntimeHandlers } from "../../application/terminal/agentSessionRuntime";
import type { SlotPool } from "../machine/heavySlots";
import { buildHooks } from "./agentSdkHooks";
import { HeavyCommandGate } from "./heavyCommandGate";
import { withHeavyCommandHooks, withoutSlotWhileAsking } from "./heavyCommandHooks";

export type ToolControlsInput = { sessionId: string; handlers: RuntimeHandlers; log: SessionLog; heavySlots?: SlotPool };

export function buildToolControls({ sessionId, handlers, log, heavySlots }: ToolControlsInput) {
  const canUseTool: CanUseTool = async (toolName, input, options) => (await handlers.onPermission({ toolName, input, toolUseId: options.toolUseID, suggestions: options.suggestions ?? [] })) as PermissionResult;
  const hooks = buildHooks((payload) => handlers.onHook(payload));
  if (!heavySlots) return { gate: null, options: { canUseTool, hooks } };
  const gate = new HeavyCommandGate({ pool: heavySlots, sessionId, log });
  return { gate, options: { canUseTool: withoutSlotWhileAsking(canUseTool, gate), hooks: withHeavyCommandHooks(hooks, gate) } };
}
