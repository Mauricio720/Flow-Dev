import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { WorkIntegration } from "../worktrees/workBaseService";
import type { ReviewStepOpen } from "./reviewStepOpen";
import type { ReviewMessenger } from "./reviewMessenger";
import { regressionIntegrationPrompt } from "./cycleProfiles/regressionIntegrationPrompt";
import { needsReplacement } from "./sessionReplacement";

const FIRST_ROUND = 1;

export type IntegrationStep = { cycle: ReviewCycleRecord; cycles: Pick<ReviewCycleWorkerDao, "transition" | "sessionTurn" | "openRound">; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send">; now: () => Date };
export type BlockedIntegration = Exclude<WorkIntegration, { kind: "ready" }>;
type ConflictingIntegration = Extract<WorkIntegration, { kind: "conflict" }>;
type RoundOptions = { round?: number; replaceRegression?: boolean };

export function blockRound(step: IntegrationStep, blocked: BlockedIntegration, options: RoundOptions = {}) {
  if (blocked.kind === "refused") return failIntegrationStep(step, blocked.reason, options.round ?? step.cycle.round);
  return openIntegrationStep(step, blocked, options);
}

async function openIntegrationStep(step: IntegrationStep, conflict: ConflictingIntegration, { round = step.cycle.round, replaceRegression = false }: RoundOptions) {
  const { cycle } = step;
  const sessionId = await usableCorrectionSession(step);
  const at = step.now();
  const next = { state: "executing" as const, stepRole: "integrate" as const, round, stepStartedAt: at, failure: null, attempt: cycle.attempt + 1, executeSessionId: sessionId, ...(replaceRegression ? { reviewSessionId: null } : {}) };
  const updated = await step.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next });
  if (!updated) return null;
  const prompt = integrationPrompt(updated, conflict);
  if (!sessionId) return step.open.open({ cycle: updated, role: "integrate", reportPath: "", prompt });
  return continueInSession(step, { cycle: updated, sessionId, prompt, at });
}

async function usableCorrectionSession({ cycle, cycles }: IntegrationStep) {
  const sessionId = cycle.executeSessionId;
  const turn = sessionId ? await cycles.sessionTurn(sessionId) : null;
  return needsReplacement(sessionId, turn) ? null : sessionId;
}

function integrationPrompt(cycle: ReviewCycleRecord, { integration, issueNumber }: ConflictingIntegration) {
  return regressionIntegrationPrompt({ folder: cycle.tasksFolder, integrationId: integration.id, baseBranch: integration.baseBranch, files: integration.files.map((file) => file.path), issueNumber });
}

async function continueInSession(step: IntegrationStep, input: { cycle: ReviewCycleRecord; sessionId: string; prompt: string; at: Date }) {
  const { cycle, sessionId } = input;
  if (cycle.round > FIRST_ROUND) await step.cycles.openRound({ cycleId: cycle.id, number: cycle.round, reviewSessionId: cycle.reviewSessionId, executeSessionId: sessionId });
  await step.messenger.send({ cycle, role: "integrate", sessionId, content: input.prompt, round: cycle.round, startedAt: input.at });
  return sessionId;
}

async function failIntegrationStep(step: IntegrationStep, reason: string, round: number) {
  const { cycle } = step;
  await step.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: "failed", stepRole: "integrate", round, stepStartedAt: step.now(), failure: reason } });
  return null;
}
