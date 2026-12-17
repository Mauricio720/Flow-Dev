import { trpc } from "@/lib/trpc/client";
import type { TerminalScope } from "./terminalContract";

type Decision = { sessionId: string; requestKey: string };

export function fetchExecutionReview(scope: TerminalScope) {
  return trpc.tasks.executionReview.get.query(scope);
}

export function acceptExecutionReview(scope: TerminalScope, input: Decision) {
  return trpc.tasks.executionReview.accept.mutate({ ...scope, ...input });
}

export function guideExecutionReview(scope: TerminalScope, input: Decision & { guidance: string }) {
  return trpc.tasks.executionReview.guide.mutate({ ...scope, ...input });
}
