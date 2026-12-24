import type { AgentChoice, SessionAgent } from "../../terminal/sessionAgentCatalog";
import { choiceProblem, modelUnavailableMessage } from "../../terminal/sessionAgentCatalog";
import type { TerminalOpenGuard } from "../terminal/terminalOpenGuard";
import type { SessionCatalogStatus } from "../terminal/sessionServiceStatus";
import type { TaskSet } from "../tasks-set/taskSetTypes";
import { TaskError } from "../tasks/taskErrors";
import { taskErrorMessage } from "../tasks/taskErrorMessage";
import type { FixType } from "./reviewFixChoices";
import type { ReviewCycleKind } from "./reviewCycleTypes";
import { activeCycleError } from "./qaStartChecks";

export type ReviewStartChecksDeps = { guard: Pick<TerminalOpenGuard, "assertTools">; agents: ReadonlySet<SessionAgent>; catalog: Pick<SessionCatalogStatus, "codexStatus">; taskId: string };

export function requireReadableTaskSet(set: TaskSet | null): TaskSet {
  if (!set || set.problem !== null) throw new TaskError("task_set_unavailable");
  return set;
}

export function requireCompleteTasks(set: TaskSet, partial: boolean) {
  const incomplete = set.tasks.filter((task) => task.status !== "completed").length;
  if (!partial && incomplete > 0) throw new TaskError("review_tasks_incomplete", { count: String(incomplete), total: String(set.tasks.length) });
}

export function requireNoActiveCycle(cycle: unknown) {
  if (!cycle) return;
  const kind = typeof cycle === "object" && cycle !== null && "kind" in cycle ? (cycle.kind as ReviewCycleKind) : "review";
  throw activeCycleError(kind);
}

export function requireNoExecutionReview(review: unknown) {
  if (review) throw new TaskError("review_direct_in_execution");
}

export function requireNoOpenSessions(count: number, allowOpenSessions: boolean) {
  if (count > 0 && !allowOpenSessions) throw new TaskError("review_sessions_open", { count: String(count) });
}

export async function requireReviewChoices(input: ReviewStartChecksDeps & { choices: { choice: AgentChoice; type?: FixType | "Padrão" }[] }) {
  const codex = await input.catalog.codexStatus(input.taskId);
  for (const entry of input.choices) validateChoice(entry, input, codex);
  for (const entry of input.choices) await checkChoiceTools(entry, input);
}

function validateChoice(entry: { choice: AgentChoice; type?: FixType | "Padrão" }, input: ReviewStartChecksDeps, codex: Awaited<ReturnType<SessionCatalogStatus["codexStatus"]>>) {
  try { requireValidChoice(entry.choice, input.agents, codex); } catch (error) { throw withChoiceType(error, entry.type); }
}

async function checkChoiceTools(entry: { choice: AgentChoice; type?: FixType | "Padrão" }, input: ReviewStartChecksDeps) {
  try { await input.guard.assertTools(entry.choice, input.taskId); } catch (error) { throw withChoiceType(error, entry.type); }
}

function withChoiceType(error: unknown, type?: string) {
  if (!type || !(error instanceof TaskError)) return error;
  const message = error.fieldErrors?.message ?? taskErrorMessage(error.reason, error.fieldErrors);
  return new TaskError(error.reason, { ...error.fieldErrors, type, message: `${message} (${type})` }, error);
}

export function requireValidChoice(choice: AgentChoice, agents: ReadonlySet<SessionAgent>, codex: Awaited<ReturnType<SessionCatalogStatus["codexStatus"]>>) {
  if (choice.agent === "codex" && !codex) throw new TaskError("agent_unavailable", { message: "O catálogo do Codex ainda não foi publicado." });
  const problem = choiceProblem(choice, agents, codex);
  if (!problem) return;
  const message = problem === "model_unavailable" ? modelUnavailableMessage(choice.model) : choice.agent === "codex" ? codex?.reason : undefined;
  throw new TaskError(problem, message ? { message } : undefined);
}
