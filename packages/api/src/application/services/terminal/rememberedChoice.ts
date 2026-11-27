import type { RecentSessionChoiceDao, RememberedPurpose } from "../../database/dao/recentSessionChoiceDao";
import { DEFAULT_SESSION_CHOICE, choiceProblem, type SessionAgent } from "../../terminal/sessionAgentCatalog";
import type { SessionCatalogStatus } from "./sessionServiceStatus";

export type SessionViewer = { projectId: string; userId: string };

export type RememberedChoiceDeps = { recentChoices?: RecentSessionChoiceDao; agents: ReadonlySet<SessionAgent>; catalog?: SessionCatalogStatus };

type RememberedChoiceInput = { taskId: string; purpose: RememberedPurpose; viewer?: SessionViewer };

export async function rememberedChoice(deps: RememberedChoiceDeps, input: RememberedChoiceInput) {
  if (!deps.recentChoices || !input.viewer) return DEFAULT_SESSION_CHOICE;
  const choice = await deps.recentChoices.latest({ ...input.viewer, purpose: input.purpose });
  if (!choice) return DEFAULT_SESSION_CHOICE;
  const codex = choice.agent === "codex" ? await deps.catalog?.codexStatus(input.taskId) : undefined;
  return choiceProblem(choice, deps.agents, codex) ? DEFAULT_SESSION_CHOICE : choice;
}
