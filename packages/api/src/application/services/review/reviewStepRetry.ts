import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewCycleWorkerDao, ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewFixBatchDao } from "../../database/dao/reviewFixBatchDao";
import type { ReviewMessenger } from "./reviewMessenger";
import type { ReviewStepOpen } from "./reviewStepOpen";
import { retryPrompt } from "./reviewRetryPrompt";
import { replacementPrompt } from "./cycleProfiles/engineProfile";
import { retryBatch } from "./reviewStepBatchRetry";
import { cycleAction } from "./cycleProfiles/engineProfile";
import type { ReviewFixBatches } from "./reviewFixBatches";
import { continueExecution } from "./reviewStepHandover";
import { handoverExecution } from "./cycleTurnHandover";

const NEXT_ROUND_OFFSET = 1;
const FIRST_ROUND = 1;
const NEW_ATTEMPT = 1;

export async function retryReviewCycle(input: { cycle: ReviewCycleRecord; cycles: Pick<ReviewCycleWorkerDao, "transition" | "previousReportPath" | "sessionTurn" | "roundVerdict" | "roundReviewReport">; batches: ReviewFixBatchDao; fixes: Pick<ReviewFixBatches, "plan" | "start">; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send">; now: () => Date }) {
  const { cycle, cycles, batches, fixes, open, messenger, now } = input;
  const role = cycle.stepRole;
  const needsReport = role === "execute" || (cycle.kind === "qa" && role === "qa" && cycle.round > FIRST_ROUND);
  const reportPath = needsReport ? await cycles.previousReportPath({ cycleId: cycle.id, round: cycle.round + NEXT_ROUND_OFFSET }) : null;
  if (needsReport && !reportPath) return;
  const sessionId = role === "execute" ? cycle.executeSessionId : cycle.reviewSessionId;
  const turn = sessionId ? await cycles.sessionTurn(sessionId) : null;
  const replace = needsReplacement(sessionId, turn);
  const at = now();
  const next = cycleAction(cycle, "retry");
  const cleared = role === "execute" ? { executeSessionId: null } : { reviewSessionId: null };
  const updated = await cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, failure: null, attempt: cycle.attempt + (replace ? NEW_ATTEMPT : 0), ...(replace ? cleared : {}) } });
  if (!updated) return;
  if (cycle.failureCode === "round_limit" && role === "execute") return retryAfterRoundLimit({ cycle, updated, reportPath, at, cycles, fixes, open, messenger });
  const batch = role === "execute" && updated.kind === "review" ? await batches.runningBatch(cycle.id) : null;
  const verdict = await cycles.roundVerdict({ cycleId: cycle.id, number: cycle.round });
  if (batch) return retryBatch({ cycle: updated, batch, reportPath: reportPath!, verdict, sessionId, replace, at, batches, open, messenger });
  if (replace || !sessionId) return void await open.open({ cycle: updated, role, reportPath: reportPath ?? "", prompt: replacementPrompt({ cycle: updated, role, reportPath, date: at }) });
  const content = retryPrompt({ cycle: updated, role, reportPath, verdict, date: at });
  await messenger.send({ cycle: updated, role, sessionId, content, round: updated.round, startedAt: at });
}

async function retryAfterRoundLimit(input: { cycle: ReviewCycleRecord; updated: ReviewCycleRecord; reportPath: string | null; at: Date; cycles: Pick<ReviewCycleWorkerDao, "roundReviewReport">; fixes: Pick<ReviewFixBatches, "plan" | "start">; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send"> }) {
  const { cycle, updated, reportPath, at, cycles, fixes, open, messenger } = input;
  const report = await cycles.roundReviewReport({ cycleId: cycle.id, number: cycle.round });
  const latestReport = report?.reportPath ?? reportPath;
  if (!latestReport) return;
  if (cycle.kind === "qa") return handoverExecution({ open, messenger }, { cycle: updated, reportPath: latestReport, at });
  if (!report) return;
  await continueExecution({ previous: cycle, updated, reportPath: latestReport, reportVersionId: report.reportVersionId, at, fixes, open, messenger });
}

function needsReplacement(sessionId: string | null, turn: ReviewSessionTurn | null) {
  return !sessionId || !turn || turn.status === "ended" || turn.status === "launch_failed" || turn.accountChanged;
}
