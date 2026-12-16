import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import type { RuntimeExit, RuntimeTokenTotals } from "../../application/terminal/agentSessionRuntime";
import { mainAssistantText } from "../../application/services/terminal/assistantTextFilter";
import { claudeTokenTotals } from "./tokenTotals";

export function initSessionId(message: SDKMessage): string | null {
  return message.type === "system" && message.subtype === "init" ? message.session_id : null;
}

export function initAgentInfo(message: SDKMessage): { version: string | null } | null {
  if (message.type !== "system" || message.subtype !== "init") return null;
  return { version: message.claude_code_version ?? null };
}

export function assistantTextOf(message: SDKMessage): string | null {
  if (message.type !== "assistant") return null;
  return mainAssistantText({ parentToolUseId: message.parent_tool_use_id, content: message.message.content as Array<{ type: string; text?: string }> });
}

const LAUNCH_BLOCKING_ERRORS: ReadonlySet<string> = new Set(["authentication_failed", "oauth_org_not_allowed", "account_on_hold", "verification_required", "billing_error", "cloud_credential_error"]);

export function launchBlockingText(message: SDKMessage): string | null {
  if (message.type !== "assistant" || !message.error || !LAUNCH_BLOCKING_ERRORS.has(message.error)) return null;
  return assistantTextOf(message) ?? message.error;
}

const USAGE_LIMIT_ERROR = "rate_limit";

export function assistantErrorExit(message: SDKMessage, spoke: boolean): RuntimeExit | null {
  if (message.type !== "assistant" || !message.error) return null;
  const kind = spoke ? "crashed" : "failed";
  if (message.error === USAGE_LIMIT_ERROR) return { kind, detail: assistantTextOf(message) ?? message.error, limit: true };
  const blocked = launchBlockingText(message);
  return blocked !== null && !spoke ? { kind, detail: blocked } : null;
}

export function resultTokenTotals(message: SDKMessage): RuntimeTokenTotals | null {
  return message.type === "result" ? claudeTokenTotals(message) : null;
}
