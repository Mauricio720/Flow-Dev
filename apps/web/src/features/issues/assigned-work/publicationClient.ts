import { trpc } from "@/lib/trpc/client";
import type { PublicationStartBody } from "./publicationContract";
import { fetchReview } from "./reviewClient";
import type { TerminalScope } from "./terminalContract";

export function fetchPublication(scope: TerminalScope) {
  return trpc.tasks.publication.get.query(scope);
}

export function fetchExecutionTime(scope: TerminalScope) {
  return trpc.tasks.publication.time.query(scope);
}

export async function fetchPublicationAgents(scope: TerminalScope) {
  return (await fetchReview(scope)).agents;
}

export function startPublication(scope: TerminalScope, body: PublicationStartBody) {
  return trpc.tasks.publication.start.mutate({ ...scope, ...body });
}

export function removeWorktree(scope: TerminalScope, requestKey: string) {
  return trpc.tasks.worktree.remove.mutate({ ...scope, requestKey });
}
