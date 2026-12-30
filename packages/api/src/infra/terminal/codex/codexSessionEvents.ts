import { codexAssistantText } from "../../../application/services/terminal/codex/codexItemTranslator";
import { codexHookEvents } from "../../../application/services/terminal/codex/codexHookTranslator";
import type { RuntimeStartInput } from "../../../application/terminal/agentSessionRuntime";
import type { ThreadNotification } from "./protocol/codexMethods";
import type { CodexTurnQueue } from "./codexTurnQueue";
import { codexUsageLimitOf, type CodexUsageLimitFailure } from "./codexTurnFailure";
import type { SessionLog } from "../../../application/services/terminal/sessionLog";
import { codexTokenTotals } from "../tokenTotals";

const TOKEN_USAGE_METHOD = "thread/tokenUsage/updated";
const ITEM_COMPLETED_METHOD = "item/completed";
const TURN_COMPLETED_METHOD = "turn/completed";

export function emitCodexNotification({ input, method, params, threadId, announce }: { input: RuntimeStartInput; method: string; params: ThreadNotification; threadId: string; announce: (id: string) => void }) {
  const id = params.threadId ?? params.thread?.id;
  if (method === "thread/started" && id) { announce(id); return; }
  if (id !== threadId) return;
  const text = params.item ? codexAssistantText({ threadId: id, mainThreadId: threadId, item: params.item, completed: method === ITEM_COMPLETED_METHOD }) : null;
  if (text) input.handlers.onAssistantText(text);
  for (const hook of codexHookEvents({ method, params }, threadId)) input.handlers.onHook(hook);
}

export function handleCodexNotification({ input, method, params, threadId, turns, sendTurn, onUsageLimit, log }: { input: RuntimeStartInput; method: string; params: ThreadNotification; threadId: string; turns: CodexTurnQueue; sendTurn: (prompt: string) => void; onUsageLimit?: (failure: CodexUsageLimitFailure) => void; log?: SessionLog }) {
  if ((params.threadId ?? params.thread?.id) !== threadId) return;
  if (method === TOKEN_USAGE_METHOD) { reportCodexTokens(input, params, log); return; }
  const usageLimit = codexUsageLimitOf(method, params);
  if (usageLimit) { onUsageLimit?.(usageLimit); return; }
  if (isLateActivity(method, params, turns)) return;
  emitCodexNotification({ input, method, params, threadId, announce: () => undefined });
  if (method === TURN_COMPLETED_METHOD) { const next = turns.complete(params.turn?.id); if (next) sendTurn(next); }
}

// Codex may report a finished command after the turn it belongs to has already completed.
function isLateActivity(method: string, params: ThreadNotification, turns: CodexTurnQueue) {
  return method === ITEM_COMPLETED_METHOD && params.item?.type !== "agentMessage" && turns.hasFinished(params.turnId);
}

function reportCodexTokens(input: RuntimeStartInput, params: ThreadNotification, log?: SessionLog) {
  const totals = codexTokenTotals(params.tokenUsage, log);
  if (totals) input.handlers.onTokenUsage?.(totals);
}
