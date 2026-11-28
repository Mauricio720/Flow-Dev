import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import type { PublicationOutcome } from "./publicationReport";
import { parsePublicationReport } from "./publicationReport";
import { launchFailedReason, SESSION_ENDED_REASON } from "./publicationReasons";

export function publicationSessionOutcome(input: { status: TerminalSessionStatus; pending: boolean; completedTurn: boolean; launchError: string | null; text: string | null; repository: { owner: string; name: string } }): PublicationOutcome | null {
  if (input.status === "asking" || input.pending) return null;
  if (input.status === "launch_failed") return blocked(launchFailedReason(input.launchError ?? "erro desconhecido"), "launch_failed");
  if (input.status === "ended" || input.status === "interrupted") return endedOutcome(input);
  if (input.status !== "waiting" || !input.completedTurn) return null;
  return parsePublicationReport({ text: input.text, repository: input.repository });
}

function endedOutcome(input: { text: string | null; repository: { owner: string; name: string } }) {
  if (input.text === null) return blocked(SESSION_ENDED_REASON, "session_ended");
  return parsePublicationReport({ text: input.text, repository: input.repository });
}

function blocked(reason: string, category: "launch_failed" | "session_ended"): PublicationOutcome {
  return { category, state: "blocked", prUrl: null, reason, commits: [], leftOut: [], report: null };
}
